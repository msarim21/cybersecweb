'use strict';

/**
 * Bot Thread — runs inside a worker_thread (one per WhatsApp bot).
 *
 * Responsibilities:
 *   1. Receive config from master via parentPort (workerData)
 *   2. Spawn + monitor bot-runner.js as a child_process (Baileys needs full isolation)
 *   3. Auto-restart child on crash with exponential back-off
 *   4. Report live status to master via parentPort.postMessage (microsecond IPC)
 *   5. Update SharedArrayBuffer slot with real-time metrics (zero-copy reads by master)
 *
 * Why child_process inside worker_thread?
 *   Baileys uses WebSockets, native crypto, and mutable globals — it must live in its
 *   own V8 isolate (child process).  The worker_thread gives us fast IPC + shared
 *   memory coordination without paying the overhead of an extra top-level process.
 */

const { workerData, parentPort } = require('worker_threads');
const { fork }                   = require('child_process');
const path                       = require('path');
const { wrapSlot }               = require('./shared-state');

const {
    botNumber,          // e.g. "923001234567"
    slotIndex,          // index into SharedArrayBuffer
    sharedBuffer,       // SharedArrayBuffer from master
    botRunnerScript,    // absolute path to worker/bot-runner.js
    env,                // env vars to forward to child
    maxRestartsPerHour, // default 12
    restartDelayMs,     // base delay before first restart
    pairing,            // pairing sessions must keep exactly one child socket
    noRestart,          // supervisor-owned sessions must not self-respawn
} = workerData;

const MAX_RESTARTS_PER_HOUR = maxRestartsPerHour ?? 12;
const BASE_RESTART_DELAY_MS = restartDelayMs     ?? 10_000;
const MAX_RESTART_DELAY_MS  = 5 * 60_000;

const slot = wrapSlot(sharedBuffer, slotIndex);

let _child          = null;
let _restartTimes   = [];
let _totalRestarts  = 0;
let _shuttingDown   = false;
let _pingInterval   = null;
let _pairingSession = Boolean(pairing);
let _noRestartSession = Boolean(noRestart);
// Set after a pairing child exits with code 75 (WhatsApp 515 restart after the
// pairing code was accepted). The replacement child must load the freshly
// registered session instead of starting another registration handshake.
let _forceNoPairing  = false;

function send(type, payload = {}) {
    try { parentPort.postMessage({ type, botNumber, ...payload }); } catch (_) {}
}

function updateSlot() {
    const nowSec = Math.floor(Date.now() / 1000);
    slot.setRunning(_child !== null && !_child.killed && _child.exitCode === null);
    slot.setRestarts(_totalRestarts);
    try {
        const usage = process.memoryUsage();
        slot.setHeapMB(Math.round(usage.heapUsed / 1024 / 1024));
    } catch (_) {}
}

function _restartDelay() {
    const attempt = Math.min(_totalRestarts, 8);
    return Math.min(BASE_RESTART_DELAY_MS * Math.pow(1.5, attempt), MAX_RESTART_DELAY_MS);
}

function _recentRestarts() {
    const hourAgo = Date.now() - 60 * 60 * 1000;
    _restartTimes = _restartTimes.filter((t) => t > hourAgo);
    return _restartTimes.length;
}

function spawnChild(opts = {}) {
    if (_shuttingDown) return;
    if (_child && !_child.killed && _child.exitCode === null) return;

    const childEnv = {
        ...env,
        BOT_NUMBER  : botNumber,
        BOT_PAIRING : (!_forceNoPairing && (opts.pairing || env.BOT_PAIRING === '1')) ? '1' : '0',
        WHATSAPP_WORKER: '1',
        BOT_ISOLATION  : '1',
    };

    _child = fork(botRunnerScript, [botNumber], {
        env    : childEnv,
        stdio  : 'inherit',
        cwd    : path.join(__dirname, '..'),
    });

    updateSlot();
    send('spawned', { pid: _child.pid, pairing: Boolean(opts.pairing) });

    _child.on('message', (msg) => {
        send('childMessage', { msg });
    });

    _child.on('exit', (code, signal) => {
        _child = null;
        updateSlot();
        send('exit', { code, signal, restarts: _totalRestarts });

        // Exit code 75 = pairing accepted, WhatsApp asked for a socket restart
        // (515). Credentials are already registered, so restart exactly once as
        // a normal session even for noRestart pairing children — otherwise the
        // bot dies at the moment pairing succeeds.
        if (!_shuttingDown && code === 75) {
            _pairingSession   = false;
            _noRestartSession = false;
            _forceNoPairing   = true;
            send('pairRestart', { reason: 'restartRequired after pairing accepted' });
            setTimeout(() => { if (!_shuttingDown) spawnChild(); }, 3000);
            return;
        }

        if (_shuttingDown || opts.noRestart) return;

        // Exit 77 = SCHEDULED memory restart (keepalive). This is a PLANNED
        // restart, not a no-session stop: respawn like a crash. Previously
        // the child exited 0 here and the code===0 branch below treated it
        // as "manually stopped" and never respawned — the bot died at every
        // 4h/6h restart (15:11 PKT on 2026-12-02) and stayed dead until a
        // manual redeploy. 77 is NOT counted toward the crash-restart limit:
        // it fires once per 4-6h by design, not in a crash loop.
        if (code === 77) {
            _totalRestarts++;
            slot.setRestarts(_totalRestarts);
            send('scheduledRestart', { delayMs: BASE_RESTART_DELAY_MS, attempt: _totalRestarts, exitCode: code });
            setTimeout(() => {
                if (!_shuttingDown) spawnChild();
            }, BASE_RESTART_DELAY_MS);
            return;
        }

        // ✅ FIX: code=0 = intentional clean exit (no session, bot stopped, or manual disconnect)
        // Do NOT restart — Supervisor syncBots() will re-evaluate. Restarting here causes
        // an infinite tight loop: no-session → exit(0) → restart → no-session → exit(0) → ...
        // This was the primary cause of R14 memory errors on Heroku.
        if (code === 0) {
            send('cleanExit', { reason: 'intentional exit (no-session or stopped)' });
            return;
        }

        const recent = _recentRestarts();
        if (recent >= MAX_RESTARTS_PER_HOUR) {
            send('restartLimitReached', { recent });
            return;
        }

        _totalRestarts++;
        _restartTimes.push(Date.now());
        slot.setRestarts(_totalRestarts);

        // Node normalizes exit codes above 255 (440 becomes 184). Treat both
        // values as WhatsApp session conflict so the old socket gets time to
        // settle before the replacement is started.
        const baseDelay = _restartDelay();
        const isConflictExit = code === 440 || code === 184;
        const delay = isConflictExit ? Math.max(60_000, baseDelay) : baseDelay;
        send('scheduledRestart', { delayMs: delay, attempt: _totalRestarts, exitCode: code });

        setTimeout(() => {
            if (!_shuttingDown) spawnChild();
        }, delay);
    });

    _child.on('error', (err) => {
        send('childError', { message: err.message });
    });
}

function stopChild(signal = 'SIGTERM') {
    const child = _child;
    if (!child || child.killed || child.exitCode !== null) {
        _child = null;
        updateSlot();
        return Promise.resolve();
    }

    return new Promise((resolve) => {
        let settled = false;
        const finish = () => {
            if (settled) return;
            settled = true;
            if (_child === child) _child = null;
            updateSlot();
            resolve();
        };

        child.once('exit', finish);
        try { child.kill(signal); } catch (_) { finish(); return; }

        // bot-runner normally flushes credentials before exiting. Never leave
        // an orphaned Baileys socket behind if that graceful shutdown stalls.
        setTimeout(() => {
            // child.killed only means Node successfully sent the signal; it
            // does not mean the process has exited. Check exitCode so a
            // stalled Baileys process still gets hard-killed.
            if (child.exitCode === null) {
                try { child.kill('SIGKILL'); } catch (_) {}
            }
            finish();
        }, signal === 'SIGKILL' ? 2_000 : 18_000);
    });
}

async function shutdown() {
    if (_shuttingDown) return;
    _shuttingDown = true;
    clearInterval(_pingInterval);
    await stopChild('SIGTERM');
    slot.clear();
    send('threadStopped');
    setTimeout(() => process.exit(0), 2000);
}

parentPort.on('message', (msg) => {
    switch (msg?.cmd) {
        case 'start':
            spawnChild({
                pairing: msg.pairing === undefined ? _pairingSession : Boolean(msg.pairing),
                noRestart: _noRestartSession,
            });
            break;
        case 'stop':
            shutdown().catch(() => process.exit(1));
            break;
        case 'restart':
            if (_noRestartSession) break;
            stopChild('SIGTERM');
            setTimeout(() => {
                _shuttingDown = false;
                spawnChild({ pairing: _pairingSession });
            }, 2000);
            break;
        case 'kill':
            stopChild('SIGKILL').catch(() => {});
            break;
        case 'promote':
            // Keep the already-authenticated socket alive. Killing it and
            // spawning a second registered socket immediately after pairing
            // can produce a 440 conflict and lose the just-created session.
            _pairingSession = false;
            _noRestartSession = false;
            send('promoted');
            break;
        case 'ping':
            send('pong', { pid: _child?.pid, running: slot.isRunning() });
            break;
        case 'shutdown':
            shutdown();
            break;
    }
});

_pingInterval = setInterval(() => {
    updateSlot();
    send('heartbeat', {
        running  : slot.isRunning(),
        restarts : _totalRestarts,
        pid      : _child?.pid ?? null,
    });
}, 15_000);

process.on('uncaughtException', (err) => {
    send('threadError', { message: err.message, stack: err.stack?.substring(0, 500) });
});

process.on('unhandledRejection', (reason) => {
    send('threadError', { message: String(reason).substring(0, 300) });
});

process.on('SIGTERM', shutdown);
process.on('SIGINT',  shutdown);

send('ready');
// Pairing is a single WhatsApp registration handshake. If its child exits,
// starting a replacement from this worker creates a second registration socket
// and invalidates the code that was already shown to the user. Preserve the
// supervisor's noRestart contract for the initial child as well as later exits.
spawnChild({
    pairing: _pairingSession,
    noRestart: _noRestartSession,
});

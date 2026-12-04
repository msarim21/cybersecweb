'use strict';
/**
 * Regression test — Railway outage 3 Dec 2026, 05:24 PKT.
 *
 * Root cause: server/index.js calls startKeepAlive() at listen time, BEFORE
 * initDb() starts the WhatsApp supervisor. The old startKeepAlive() only
 * skipped the legacy whole-process scheduleAutoRestart when the supervisor
 * was ALREADY active, so on Railway (WHATSAPP_HOST_DYNO=web) the timer was
 * armed anyway; 6h later it did process.exit(0), Railway's On-Failure
 * restart policy ignores exit 0, and the container sat "Completed" + dead
 * (502) for ~31h. The e191fce exit-77 fix only covered the bot CHILD.
 *
 * This test reproduces the Railway startup sequence: startKeepAlive() with
 * no supervisor running yet, BOT_RESTART_HOURS shrunk to ~0.36s so the
 * legacy timer would fire inside the test. It FAILS on the old code
 * (process.exit(0) called at ~0.9s) and PASSES on the fixed code (no exit
 * at all — the parent stays up, bot children self-restart via exit 77).
 *
 * Run: BOT_RESTART_HOURS is set inside the script; just run:
 *   node scripts/test-keepalive-no-full-restart.js
 */
process.env.WHATSAPP_HOST_DYNO = 'web';
process.env.BOT_RESTART_HOURS = '0.0001'; // ~0.36s — legacy timer fires fast
delete process.env.DYNO;
delete process.env.BOT_FORCE_FULL_RESTART;
delete process.env.WEB_API_ONLY;

const { startKeepAlive, stopKeepAlive } = require('../keepalive');

const realExit = process.exit.bind(process);
const exitCalls = [];
process.exit = (code) => { exitCalls.push(code); };

const logs = [];
const realLog = console.log.bind(console);
console.log = (...args) => { logs.push(args.join(' ')); };

let failures = 0;
function check(name, ok, detail) {
  realLog(`${ok ? 'PASS' : 'FAIL'} — ${name}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
}

startKeepAlive();

setTimeout(() => {
  console.log = realLog;
  process.exit = realExit;
  try { stopKeepAlive(); } catch (_) {}

  check(
    'parent process never exits on the scheduled restart (Railway stays up)',
    exitCalls.length === 0,
    exitCalls.length ? `process.exit called with: ${exitCalls.join(', ')}` : 'no exit call',
  );
  check(
    'skip message logged for the WhatsApp-host process',
    logs.some((l) => l.includes('no whole-process restart')),
    'expected "[KeepAlive] WhatsApp-host process — no whole-process restart"',
  );
  check(
    'no legacy "Restarting now..." line (timer never armed)',
    !logs.some((l) => l.includes('Scheduled auto-restart — full memory cleanup')),
  );

  realLog(failures === 0
    ? 'ALL CHECKS PASSED — scheduled restart can no longer kill the parent process.'
    : `${failures} CHECK(S) FAILED — the whole-process restart bug is still present.`);
  realExit(failures === 0 ? 0 : 1);
}, 1500);

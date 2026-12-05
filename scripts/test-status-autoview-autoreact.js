'use strict';
/**
 * Regression test — autoViewStatus / autoReactStatus dead in SELF mode.
 *
 * Bug: in self/private mode, a status update from anyone except the owner
 * never reached the status hooks in case.js, so `.autoviewstatus on` and
 * `.autoreactstatus on` silently did nothing:
 *   1. pair.js fast guard `continue`d every non-command, non-fromMe notify
 *      message from a non-owner — a contact's status is exactly that.
 *   2. case.js private-mode guard `return`ed for the same reason before
 *      the status@broadcast block (~line 4550) ever ran.
 * Secondary bug: the pair.js background auto-view read
 * global.db.data.settings — a store nothing in the codebase ever writes —
 * so it could never be true even in public mode. It now reads the real
 * Settings module (setting.json) and covers every message in the batch.
 *
 * This test calls the REAL case.js handler with a stubbed socket in SELF
 * mode (public=false) and a synthetic status message from a non-owner
 * contact, with both settings ON, and asserts the view (readMessages) and
 * the react (sendMessage to status@broadcast) actually fire. It FAILS on
 * the old code (both hooks silently skipped) and PASSES on the fixed code.
 *
 * Run: node scripts/test-status-autoview-autoreact.js
 * Uses an isolated fake bot number so the real setting.json is untouched.
 */
process.env.BOT_NUMBER = '999000111222';

const fs = require('fs');
const path = require('path');
const Module = require('module');

// ── No node_modules in this environment (same constraint as the other
// scripts/* tests: they must run offline with no deps installed). case.js
// requires @whiskeysockets/baileys + chalk/axios/etc. at the top, so stub
// any external module that fails to resolve. Local (./...) requires load
// for real. The Baileys functions the status path actually uses get REAL
// semantics — a truthy stub for areJidsSameUser would make the private-mode
// guard pass for the wrong reason and the test would prove nothing.
function makeUniversalStub() {
  const fn = function () { return stub; };
  const stub = new Proxy(fn, {
    get(_t, p) {
      // Awaited stubs must NOT look thenable, or `await stub()` hangs.
      if (p === 'then' || p === Symbol.for('nodejs.util.inspect.custom')) return undefined;
      // Arithmetic/string coercion on stubs (e.g. speed() - t0 at load time).
      if (p === Symbol.toPrimitive) return (hint) => (hint === 'number' ? 0 : '');
      if (p === '__esModule') return false;
      return stub;
    },
    apply() { return stub; },
    construct() { return stub; },
  });
  return stub;
}
const _jidNum = (j) => String(j || '').split(':')[0].split('@')[0].replace(/[^0-9]/g, '');
const _jidNorm = (j) => {
  const s = String(j || '').replace(/:\d+@/, '@');
  return s.includes('@') ? s : `${_jidNum(s)}@s.whatsapp.net`;
};
function baileysStub() {
  const base = makeUniversalStub();
  return new Proxy(base, {
    get(t, p) {
      if (p === 'areJidsSameUser') return (a, b) => _jidNorm(a) === _jidNorm(b);
      if (p === 'jidNormalizedUser') return (j) => _jidNorm(j);
      if (p === 'getContentType') return (msg) => (msg ? Object.keys(msg)[0] : undefined);
      if (p === 'downloadMediaMessage') return async () => Buffer.alloc(0);
      if (p === 'downloadContentFromMessage') return async function * () {};
      return Reflect.get(t, p);
    },
  });
}
const _origLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (!request.startsWith('.') && !request.startsWith('/')) {
    try {
      return _origLoad.call(this, request, parent, isMain);
    } catch (e) {
      if (e && e.code === 'MODULE_NOT_FOUND') {
        if (request === '@whiskeysockets/baileys') return baileysStub();
        return makeUniversalStub();
      }
      throw e;
    }
  }
  return _origLoad.call(this, request, parent, isMain);
};

const BOT_JID = '999000111222@s.whatsapp.net';
const POSTER = '923001234567@s.whatsapp.net'; // non-owner contact posting a status
const STATUS_ID = 'STATUS123456';

let failures = 0;
function check(name, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'} — ${name}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
}

const { getSetting, setSetting } = require('../setting/Settings.js');
const handleMessage = require('../case.js');

const calls = { readMessages: [], sendMessage: [] };
const sock = {
  user: { id: BOT_JID },
  public: false, // SELF mode — the bug scenario
  _cachedBotNumber: BOT_JID,
  decodeJid: (j) => String(j || '').split(':')[0] + '@s.whatsapp.net',
  readMessages: async (keys) => { calls.readMessages.push(keys); },
  sendMessage: async (jid, content, opts) => {
    calls.sendMessage.push({ jid, content, opts });
    return { key: { id: 'SENT1' } };
  },
  sendPresenceUpdate: async () => {},
  groupMetadata: async () => null,
  store: undefined,
};

function statusMsg(id) {
  return {
    key: { remoteJid: 'status@broadcast', id, participant: POSTER, fromMe: false },
    chat: 'status@broadcast',
    sender: POSTER,
    isGroup: false,
    isNewsletter: false,
    message: { imageMessage: { caption: 'test status' } },
    mtype: 'imageMessage',
    body: '',
    text: '',
    pushName: 'Test Poster',
    pushname: 'Test Poster',
    quoted: null,
    mentionedJid: [],
    reply: async () => {},
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  // ── Setup: both features ON, no delays ──
  setSetting(BOT_JID, 'autoViewStatus', true);
  setSetting(BOT_JID, 'autoStatusReact', true);
  setSetting(BOT_JID, 'autoViewStatusDelay', 0);
  setSetting(BOT_JID, 'autoReactStatusDelay', 0);
  await sleep(600); // let the debounced Settings write land (not required for the test — getSetting reads memory)

  // ── Test 1: self mode + settings ON → view + react must fire ──
  calls.readMessages.length = 0;
  calls.sendMessage.length = 0;
  await handleMessage(sock, statusMsg(STATUS_ID), { type: 'notify' }, {});
  await sleep(400); // status hooks are fire-and-forget setTimeout(0)

  const viewed = calls.readMessages.flat();
  check(
    'autoViewStatus views a contact status in SELF mode',
    viewed.some((k) => k.remoteJid === 'status@broadcast' && k.id === STATUS_ID && k.participant === POSTER),
    viewed.length ? JSON.stringify(viewed) : 'readMessages never called',
  );

  const reacts = calls.sendMessage.filter((c) => c.jid === 'status@broadcast' && c.content?.react);
  const reactOk = reacts.some((c) =>
    c.content.react.key?.id === STATUS_ID &&
    Array.isArray(c.opts?.statusJidList) && c.opts.statusJidList[0] === POSTER &&
    typeof c.content.react.text === 'string' && c.content.react.text.length > 0);
  check(
    'autoReactStatus reacts to a contact status in SELF mode (statusJidList = poster)',
    reactOk,
    reacts.length ? JSON.stringify(reacts) : 'no react sendMessage call',
  );
  check(
    'no other outgoing message for a status (no banned/chatbot reply to status@broadcast)',
    calls.sendMessage.length === reacts.length,
    `${calls.sendMessage.length} sendMessage call(s), ${reacts.length} react(s)`,
  );

  // ── Test 2: settings OFF → nothing fires ──
  setSetting(BOT_JID, 'autoViewStatus', false);
  setSetting(BOT_JID, 'autoStatusReact', false);
  calls.readMessages.length = 0;
  calls.sendMessage.length = 0;
  await handleMessage(sock, statusMsg('STATUS_OFF_1'), { type: 'notify' }, {});
  await sleep(400);
  check(
    'settings OFF → no view and no react',
    calls.readMessages.length === 0 && calls.sendMessage.length === 0,
    `readMessages=${calls.readMessages.length} sendMessage=${calls.sendMessage.length}`,
  );

  // ── Test 3: pair.js fast guard must let a status through in self mode ──
  const pairSrc = fs.readFileSync(path.join(__dirname, '..', 'pair.js'), 'utf8');
  const guardLine = pairSrc.split('\n').find((l) => l.includes('!nexus.public') && l.includes('_isCommandMessage') && l.includes('chatUpdate.type'));
  check('pair.js fast guard mentions the status exemption', Boolean(guardLine && guardLine.includes('_isStatusMsg')), guardLine ? guardLine.trim().slice(0, 120) : 'guard line not found');
  if (guardLine) {
    const condSrc = guardLine.slice(guardLine.indexOf('if (') + 4, guardLine.lastIndexOf(') {'));
    const nexus = { public: false };
    const _isCommandMessage = false;
    const _isModeCmd = false;
    const _isSystemProto = false;
    const _isStatusMsg = true;
    const chatUpdate = { type: 'notify' };
    const nexusboijid = { key: { fromMe: false } };
    let guardBlocks = null;
    try { guardBlocks = eval(condSrc); } catch (e) { guardBlocks = `eval error: ${e.message}`; }
    check('pair.js fast guard does NOT block a status in self mode', guardBlocks === false, `condition evaluated to ${guardBlocks}`);
  }

  // ── Test 4: case.js private-mode guard must exempt statuses ──
  const caseSrc = fs.readFileSync(path.join(__dirname, '..', 'case.js'), 'utf8');
  const caseGuard = caseSrc.split('\n').find((l) => l.includes('!_isModeToggleCmd') && l.includes('!_isSelfChatCommand'));
  check(
    'case.js private-mode guard exempts status messages',
    Boolean(caseGuard && caseGuard.includes('!_isStatusMsg')),
    caseGuard ? caseGuard.trim() : 'guard line not found',
  );

  // ── Cleanup: remove the isolated fake-bot settings dir ──
  try { fs.rmSync(path.join(__dirname, '..', 'bots', '999000111222'), { recursive: true, force: true }); } catch (_) {}

  console.log(failures === 0 ? '\nALL STATUS AUTO-VIEW/REACT TESTS PASSED' : `\n${failures} TEST(S) FAILED`);
  process.exit(failures === 0 ? 0 : 1);
})().catch((err) => {
  console.error('TEST CRASHED:', err);
  try { fs.rmSync(path.join(__dirname, '..', 'bots', '999000111222'), { recursive: true, force: true }); } catch (_) {}
  process.exit(1);
});

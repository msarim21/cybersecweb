'use strict';
/**
 * Regression test — antiedit reports nothing in SELF mode.
 *
 * Sarim's report (2026-12-05, screenshot): a contact edited a message
 * ("Nsjsjbjzj", Edited 12:56 PM) and deleted another, and the bot sent NO
 * antiedit report. Config is on (database/antiedit_config.json mode
 * "private" — tracked in git, so redeploys keep it via the global fallback).
 *
 * Baileys 7.0.0-rc14 delivers edits as `messages.update`
 * (process-message.js MESSAGE_EDIT case): update.message =
 * { editedMessage: { message: <new content> } }, key.id = ORIGINAL id.
 * pair.js re-emits that as a synthetic upsert with
 * { protocolMessage: { type: 14, key: <orig key>, editedMessage: <new> } },
 * which the case.js antiedit detector is supposed to catch.
 *
 * This test drives the REAL case.js handler with that exact synthetic
 * message (plus the direct-upsert editedMessage form) and a pre-stored
 * original, in SELF mode, and asserts the ANTI-EDIT report is sent.
 *
 * Run: node scripts/test-antiedit.js
 * Uses an isolated fake bot number so the real configs are untouched.
 */
process.env.BOT_NUMBER = '999000111222';

const fs = require('fs');
const path = require('path');
const Module = require('module');

// ── No node_modules in this environment (same constraint as the other
// scripts/* tests). Stub any external module that fails to resolve; local
// (./...) requires load for real. Baileys functions the edit path uses get
// REAL semantics — a truthy stub for areJidsSameUser would make guards pass
// for the wrong reason and the test would prove nothing.
function makeUniversalStub() {
  const fn = function () { return stub; };
  const stub = new Proxy(fn, {
    get(_t, p) {
      if (p === 'then' || p === Symbol.for('nodejs.util.inspect.custom')) return undefined;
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
const CONTACT = '923001234567@s.whatsapp.net'; // DM chat with a non-owner contact
const AE_CFG_FILE = path.join(__dirname, '..', 'database', 'antiedit_config_999000111222.json');

let failures = 0;
function check(name, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'} — ${name}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
}

const handleMessage = require('../case.js');

const calls = { sendMessage: [] };
const sock = {
  user: { id: BOT_JID },
  public: false, // SELF mode — the real scenario
  _cachedBotNumber: BOT_JID,
  decodeJid: (j) => String(j || '').split(':')[0] + '@s.whatsapp.net',
  readMessages: async () => {},
  sendMessage: async (jid, content, opts) => {
    calls.sendMessage.push({ jid, content, opts });
    return { key: { id: 'SENT1' } };
  },
  sendPresenceUpdate: async () => {},
  groupMetadata: async () => null,
  store: undefined,
};

function baseMsg(overrides) {
  return {
    key: { remoteJid: CONTACT, id: 'MSG1', fromMe: false },
    chat: CONTACT,
    sender: CONTACT,
    isGroup: false,
    isNewsletter: false,
    message: { conversation: '' },
    mtype: 'conversation',
    body: '',
    text: '',
    pushName: 'Test Poster',
    pushname: 'Test Poster',
    quoted: null,
    mentionedJid: [],
    reply: async () => {},
    ...overrides,
  };
}

// Pre-store an original exactly like pair.js's ANTIEDIT CACHE does.
function storeOriginal(chatId, msgId, content) {
  if (!global._antieditStore) global._antieditStore = new Map();
  if (!global._antieditStore.has(chatId)) global._antieditStore.set(chatId, new Map());
  global._antieditStore.get(chatId).set(msgId, {
    content, sender: CONTACT, fromMe: false, mtype: 'conversation', _ts: Date.now(),
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function setMode(mode) {
  fs.writeFileSync(AE_CFG_FILE, JSON.stringify({ mode }, null, 2));
}

(async () => {
  setMode('private');

  // ── Test 1: synthetic re-emitted edit (messages.update → upsert, type 14) ──
  storeOriginal(CONTACT, 'ORIGMSG001', 'hello original');
  calls.sendMessage.length = 0;
  await handleMessage(sock, baseMsg({
    key: { remoteJid: CONTACT, id: 'AEUPDORIGMSG001', fromMe: false },
    message: { protocolMessage: {
      type: 14,
      key: { remoteJid: CONTACT, id: 'ORIGMSG001', fromMe: false },
      editedMessage: { conversation: 'hello EDITED' },
    } },
    mtype: 'protocolMessage',
  }), { type: 'notify' }, {});
  await sleep(300);
  const report1 = calls.sendMessage.find((c) => typeof c.content?.text === 'string' && c.content.text.includes('ANTI-EDIT'));
  check(
    'antiedit reports a re-emitted type-14 edit in SELF mode (private → bot DM)',
    Boolean(report1 && report1.jid === BOT_JID),
    report1 ? `sent to ${report1.jid}` : `no report; sendMessage calls: ${calls.sendMessage.length}`,
  );
  check(
    'report shows old AND new text',
    Boolean(report1 && report1.content.text.includes('hello original') && report1.content.text.includes('hello EDITED')),
    report1 ? report1.content.text.slice(0, 160).replace(/\n/g, ' | ') : 'no report',
  );

  // ── Test 2: direct-upsert form (editedMessage wrapper, orig key id) ──
  storeOriginal(CONTACT, 'ORIGMSG002', 'second original');
  calls.sendMessage.length = 0;
  await handleMessage(sock, baseMsg({
    key: { remoteJid: CONTACT, id: 'ORIGMSG002', fromMe: false },
    message: { editedMessage: { message: { conversation: 'second EDITED' } } },
    mtype: 'editedMessage',
  }), { type: 'notify' }, {});
  await sleep(300);
  const report2 = calls.sendMessage.find((c) => typeof c.content?.text === 'string' && c.content.text.includes('ANTI-EDIT'));
  check(
    'antiedit reports a direct-upsert editedMessage edit',
    Boolean(report2 && report2.content.text.includes('second original') && report2.content.text.includes('second EDITED')),
    report2 ? 'reported' : `no report; sendMessage calls: ${calls.sendMessage.length}`,
  );

  // ── Test 3: mode off → no report ──
  setMode('off');
  storeOriginal(CONTACT, 'ORIGMSG003', 'third original');
  calls.sendMessage.length = 0;
  await handleMessage(sock, baseMsg({
    key: { remoteJid: CONTACT, id: 'AEUPDORIGMSG003', fromMe: false },
    message: { protocolMessage: {
      type: 14,
      key: { remoteJid: CONTACT, id: 'ORIGMSG003', fromMe: false },
      editedMessage: { conversation: 'third EDITED' },
    } },
    mtype: 'protocolMessage',
  }), { type: 'notify' }, {});
  await sleep(300);
  check(
    'mode off → no antiedit report',
    calls.sendMessage.length === 0,
    `sendMessage calls: ${calls.sendMessage.length}`,
  );

  // ── Cleanup ──
  try { fs.unlinkSync(AE_CFG_FILE); } catch (_) {}
  try { fs.unlinkSync(path.join(__dirname, '..', 'database', 'antidelete_store_999000111222.json')); } catch (_) {}
  try { fs.rmSync(path.join(__dirname, '..', 'database', 'bots', '999000111222'), { recursive: true, force: true }); } catch (_) {}

  console.log(failures === 0 ? '\nALL ANTIEDIT TESTS PASSED' : `\n${failures} TEST(S) FAILED`);
  process.exit(failures === 0 ? 0 : 1);
})().catch((err) => {
  console.error('TEST CRASHED:', err);
  try { fs.unlinkSync(AE_CFG_FILE); } catch (_) {}
  try { fs.unlinkSync(path.join(__dirname, '..', 'database', 'antidelete_store_999000111222.json')); } catch (_) {}
  try { fs.rmSync(path.join(__dirname, '..', 'database', 'bots', '999000111222'), { recursive: true, force: true }); } catch (_) {}
  process.exit(1);
});

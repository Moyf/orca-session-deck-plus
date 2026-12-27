const test = require('node:test');
const assert = require('node:assert/strict');
const { identity, organization } = require('../src/plus/classic/organization.ts');

const row = { id: 'nav', sessionId: 'a', workspaceId: 'w', hostId: 'local', runtimeId: 'm',
  title: 'private title', status: 'done', stateChangedAt: 100, lastMessageAt: 150 };

test('preferences follow stable chats, never titles, other hosts, pairings or terminal replacements', () => {
  assert.equal(identity(row), identity({ ...row, id: 'new-tab', title: 'other' }));
  for (const delta of [{ sessionId: 'b' }, { workspaceId: 'v' }, { hostId: 'runtime:x' },
      { runtimeId: 'n' }, { pairingRevision: 2 }, { terminalId: 'term' }])
    assert.notEqual(identity(row), identity({ ...row, ...delta }));
  const a = { ...row, terminalPane: true };
  assert.notEqual(identity(a), identity({ ...a, id: 'new-terminal' }));
});

test('pins retain order through hide, reload, missing inventory and background activity', () => {
  let stored = '';
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true,
    value: { getItem: () => stored, setItem: (_, text) => { stored = text; } } });
  try {
    const other = { ...row, sessionId: 'b', id: 'other' };
    let prefs = organization();
    prefs.change(row, 'pin');
    prefs.change(other, 'pin');
    prefs.change(row, 'hide');
    assert.ok(!stored.includes(row.title));
    prefs = organization();
    prefs.reconcile([]);
    assert.deepEqual(prefs.partition([]).pinned, []);
    for (const delta of [{ unread: true }, { status: 'offline' }, { title: 'changed', avatar: 'new' },
        { lastMessageAt: null, stateChangedAt: 0 }, { stateChangedAt: 500, lastMessageAt: 600 },
        { status: 'unknown', stateChangedAt: Date.now() + 1 }, { botNeedsYou: true }]) {
      prefs.reconcile([other, { ...row, ...delta }]);
      assert.deepEqual(prefs.partition([other, row]).concealed, [row]);
    }
    prefs.reconcile([{ ...row, lastMessageAt: Date.now() + 1 }]);
    assert.deepEqual(organization().partition([other, row]).pinned, [row, other]);
    prefs.change(row, 'hide');
    prefs.reconcile([{ ...row, status: 'working', stateChangedAt: Date.now() + 1 }]);
    assert.deepEqual(prefs.partition([row]).pinned, [row]);
    prefs.change(row, 'hide');
    prefs.change(row, 'restore');
    prefs.change(row, 'unpin');
    assert.deepEqual(prefs.partition([row]).ordinary, [row]);
    const remote = { ...row, hostId: 'runtime:host' };
    prefs.change(remote, 'hide');
    prefs.reconcile([{ ...remote, stateChangedAt: 101 }]);
    assert.deepEqual(prefs.partition([remote]).ordinary, [remote]);
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
});

test('batch restore includes Bot sessions and preserves pins and inaccessible identities', () => {
  const prefs = organization();
  const bot = { ...row, botHome: true, sessionId: 'home', id: 'home' };
  const paired = { ...bot, hostId: 'runtime:other', id: 'remote' };
  const absent = { ...row, workspaceId: 'missing', id: 'absent' };
  const second = { ...row, sessionId: 'b', id: 'b' };
  const disabled = { ...paired, hostId: 'runtime:disabled', id: 'off' };
  const otherRuntime = { ...row, runtimeId: 'other', id: 'other' };
  const rows = [row, second, bot, paired, absent, disabled, otherRuntime];
  prefs.change(row, 'pin');
  prefs.change(bot, 'pin');
  for (const target of rows) prefs.change(target, 'hide');
  prefs.restoreSessions(prefs.partition([row, second, bot, paired]).concealed);
  assert.deepEqual(prefs.partition(rows), {
    pinned: [row, bot], ordinary: [second, paired], concealed: [absent, disabled, otherRuntime],
  });
});

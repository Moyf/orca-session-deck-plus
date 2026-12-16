'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createLocalRuntime, projectInventory } = require('../src/plus/local-runtime.cjs');

async function click(mode) {
  const split = mode.startsWith('split');
  const bot = !split && mode !== 'git';
  const workspace = bot ? 'folder:demo' : 'repo::/example';
  const paneKey = 'structured-agent-session-current:leaf';
  const home = { worktreeId: workspace, displayName: 'Fixture', hostId: 'local',
    botHome: bot, bot: bot ? 'Example' : undefined,
    agents: [{ paneKey, state: 'done', stateStartedAt: 100, agentType: 'codex' }] };
  const tab = { id: 'target', type: 'agent-session', sessionId: 'current', title: 'Fixture' };
  const snapshot = { worktree: workspace, activeTabId: 'other', tabs: [tab],
    tabGroups: [{ id: 'g', tabOrder: ['target', 'other'] }] };
  const row = projectInventory({ worktrees: [home], runtimeId: 'runtime' }, { snapshots: [snapshot] }).sessions[0];
  let clock = 0, opened = false, samples = 0;
  const writes = [];
  const back = mode === 'back';
  const primary = back ? 'main' : 'pop';
  let focused = back || mode === 'already' ? 'pop' : 'main';
  function windows() {
    samples++;
    const view = { activeWorkspace: { hostId: 'local', workspaceKey: workspace } };
    const main = { kind: 'main', windowKey: 'main', live: true, focused: focused === 'main', claims: [], view };
    const pop = { kind: split ? 'tab' : bot ? 'bot' : 'project', windowKey: 'pop',
      live: mode !== 'dead', focused: focused === 'pop' || mode === 'dual',
      claims: [split ? { kind: 'group', hostId: 'local', workspaceKey: workspace, groupId: 'g' }
        : bot ? { kind: 'bot', hostId: 'local', homeWorkspaceKey: back ? 'folder:other' : workspace, botId: 'b' }
          : { kind: 'project', hostId: 'local', repoId: 'repo' }],
      view: { activeWorkspace: { hostId: mode === 'foreign' ? 'runtime:other' : 'local', workspaceKey: workspace },
        split: split ? { activeGroupId: 'g', activeTabId: opened && mode !== 'split-stale' ? 'target' : 'other' } : undefined } };
    if (mode === 'lost' && opened) { pop.focused = false; main.focused = true; }
    const ownerByWorkspace = back || split || mode === 'lost-owner' && samples > 2 ? {} : { ['local|' + workspace]: 'pop' };
    return { windows: [main, pop], ownerByWorkspace };
  }
  const runtime = createLocalRuntime(async () => ({ metadata: { runtimeId: 'runtime' }, read: async (method, params) => {
    switch (method) {
      case 'worktree.ps': return { worktrees: [home] };
      case 'session.tabs.list': return { ...snapshot, activeTabId: opened && (!split || mode === 'split-stale') ? 'target' : 'other',
        tabGroups: mode === 'split-missing' ? [] : snapshot.tabGroups };
      case 'bots.list': return { bots: [{ id: 'b', name: home.bot, hostId: 'local', folderWorkspaceId: 'demo' }] };
      case 'agent.show': return { kind: 'chat', orcaSessionId: 'root', places: [{ hostId: 'local', worktreeId: workspace, paneKey }] };
      case 'bots.chats': return { bot: home.bot, chats: [{ id: 'root', closed: false }] };
      case 'window.list': return windows();
      case 'window.focus':
        assert.equal(params.windowKey, primary);
        writes.push('focus:' + primary);
        if (mode !== 'ignored') focused = primary;
        return { focused: true };
      case 'bots.chats.open':
        assert.deepEqual(params, { bot: 'b', chatId: 'root', focus: true });
        writes.push('bot'); opened = true;
        return { focused: true, bot: home.bot, chatId: 'root', sessionId: 'current' };
      case 'session.tabs.activate':
        assert.equal(params.tabId, 'target');
        writes.push('tab'); opened = true; return {};
      case 'agentActivity.setRead': writes.push('read'); return {};
      default: throw Error(method);
    }
  }}), { focused: async () => 'folder:stale-main', pause: async () => { clock += 400; }, now: () => clock });
  const result = await runtime.open(row, undefined, 100);
  return [result.exact, writes];
}

test('main to detached Bot/project, already focused Bot, and back to main', async () => {
  assert.deepEqual(await click('bot'), [true, ['focus:pop', 'bot', 'read']]);
  assert.deepEqual(await click('already'), [true, ['bot', 'read']]);
  assert.deepEqual(await click('back'), [true, ['focus:main', 'bot', 'read']]);
  assert.deepEqual(await click('git'), [true, ['focus:pop', 'tab', 'read']]);
});

test('detached group uses its own selection, not the parent active tab', async () => {
  assert.deepEqual(await click('split'), [true, ['focus:pop', 'tab', 'read']]);
  assert.deepEqual(await click('split-stale'), [false, ['focus:pop', 'tab']]);
  assert.deepEqual(await click('split-missing'), [false, []]);
});

test('no fallback to main or read receipt after ambiguous ownership, refusal or focus drift', async () => {
  for (const mode of ['dual', 'dead']) assert.deepEqual(await click(mode), [false, []], mode);
  for (const mode of ['ignored', 'foreign', 'lost-owner'])
    assert.deepEqual(await click(mode), [false, ['focus:pop']], mode);
  assert.deepEqual(await click('lost'), [false, ['focus:pop', 'bot']]);
});

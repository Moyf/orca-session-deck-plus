'use strict';

// Orca 1.4.310: ownerByWorkspace is sparse (main is implicit). A detached
// group overrides that owner for its tabs, and has its own view.split.
function route(list, workspace, tabs, tabId) {
  const windows = list?.windows;
  if (!Array.isArray(windows)) return null;
  if (windows.length === 1 && windows[0]?.kind === 'main' &&
      !Object.keys(list.ownerByWorkspace ?? {}).length) return { single: true };
  const owners = list.ownerByWorkspace;
  if (!owners || typeof owners !== 'object' || Array.isArray(owners) ||
      windows.filter(w => w.kind === 'main' && w.windowKey === 'main').length !== 1 ||
      new Set(windows.map(w => w.windowKey)).size !== windows.length ||
      windows.some(w => !w.windowKey || !Array.isArray(w.claims) ||
        !['main', 'bot', 'workspace', 'project', 'tab'].includes(w.kind))) return null;
  const focused = windows.filter(w => w.live === true && w.focused === true);
  if (focused.length > 1) return null;
  const identity = 'local|' + workspace;
  let key = Object.hasOwn(owners, identity) ? owners[identity] : 'main';
  const groups = new Map();
  for (const w of windows) {
    for (const c of w.claims) {
      if (c.hostId !== 'local') continue;
      if (c.kind === 'bot' && c.homeWorkspaceKey === workspace ||
          c.kind === 'workspace' && c.workspaceKey === workspace) {
        if (key !== w.windowKey) return null;
      }
      if (c.kind === 'group' && c.workspaceKey === workspace) {
        if (w.kind !== 'tab' || !c.groupId || groups.has(c.groupId)) return null;
        groups.set(c.groupId, w.windowKey);
      }
    }
  }
  let groupId;
  if (groups.size) {
    const matches = tabs.tabGroups?.filter(g => g.tabOrder?.includes(tabId));
    if (!tabId || matches?.length !== 1 || !matches[0].id) return null;
    if (groups.has(matches[0].id)) {
      groupId = matches[0].id;
      key = groups.get(groupId);
    }
  }
  const owner = windows.find(w => w.windowKey === key);
  if (owner?.live !== true || (owner.kind === 'tab') !== !!groupId) return null;
  return { key, groupId, owner, focused: focused[0] };
}

// Do not use workspace.readContext (main's persisted selection) to acknowledge
// a different window. Never claim, release or move tabs to obtain focus.
async function prepareWindow({ read, row, before, cancelled, pause }) {
  let list;
  try { list = await read('window.list', {}, 1400); }
  catch (error) {
    if (error?.stage === 'method_not_found') return { single: true };
    return null;
  }
  for (let i = 0; i < 8 && list?.windows?.length === 0; i++) {
    await pause();
    if (cancelled()) return null;
    list = await read('window.list', {}, 1400);
  }
  const initial = route(list, row.workspaceId, before, row.tabId);
  if (!initial || initial.single) return initial;
  if (!initial.focused || cancelled()) return null;
  const { key, groupId } = initial;
  async function sample(tabs, tabId) {
    const current = route(await read('window.list', {}, 1400), row.workspaceId, tabs, tabId);
    if (cancelled() || current?.key !== key || current.groupId !== groupId) return null;
    return current;
  }
  if (initial.focused !== initial.owner) {
    if ((await read('window.focus', { windowKey: key }, 2000))?.focused !== true) return null;
    for (let i = 0; ; i++) {
      if (cancelled()) return null;
      const current = await sample(before, row.tabId);
      if (!current) return null;
      if (current.owner === current.focused) break;
      if (i >= 8 || (current.focused && current.focused.windowKey !== initial.focused.windowKey)) return null;
      await pause();
    }
  }
  return {
    async selection(tabs, tabId) {
      const current = await sample(tabs, tabId);
      if (!current || current.focused !== current.owner) return null;
      const view = current.owner.view;
      const active = view?.activeWorkspace;
      if (active?.hostId !== 'local' || !active.workspaceKey) return null;
      if (groupId && (active.workspaceKey !== row.workspaceId || view.split?.activeGroupId !== groupId)) return null;
      return { workspace: active.workspaceKey, tab: groupId ? view.split.activeTabId : tabs.activeTabId };
    }
  };
}
module.exports = { prepareWindow };

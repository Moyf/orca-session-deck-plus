import { organizePanel } from './organize-panel.mjs';
// Reproduce the Plus presentation from the historical v0.1.3 directory source.
// No worker, transport, credential file, or historical bundle is imported here.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ORIGINAL = 'a03f66cecb53a4c53b9e23f3045ae0ab665afdd7';
const files = ['bot-layout.ts', 'dots.css', 'dots.html', 'dots.ts', 'inventory-view.ts', 'light-visuals.ts', 'model.ts'];
const privateOverlay = new URL('./private-panel.overlay.patch', import.meta.url);
const oldFiles = [...files];
files.push('inactive-bots.ts');
const panel = new URL('../src/plus/classic/', import.meta.url);
const lockUrl = new URL('../classic-panel.lock.json', import.meta.url);
const [mode = '--check', checkout] = process.argv.slice(2);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
function replaceOne(text, old, replacement) {
  if (text.split(old).length !== 2) throw Error('Classic panel source drift.');
  return text.replace(old, () => replacement);
}
function render(name, source) {
  if (name === 'dots.html') {
    source = replaceOne(source, '<body>', '<body hidden>');
    source = replaceOne(source, 'role="status">Loading sessions…</p>', 'role="status"></p>');
    source = replaceOne(source, 'Hide inactive worker workspaces', 'Hide inactive workers');
    source = replaceOne(source, '<option value="today">', '<option value="1080">18 hours</option><option value="today">');
    const display = '        <fieldset class="settings-group">\n          <legend>Display</legend>';
    source = replaceOne(source, display,
      '        <label class="language-row">Language <select id="language"><option value="auto">Follow Orca</option><option value="en">English</option><option value="zh">简体中文</option></select></label>\n' + display);
    source = replaceOne(source, '      </div>\n      <input id="search"',
      "        <fieldset class=\"settings-group\">\n          <legend>Paired computers</legend>\n          <label title=\"Show Bot chats from paired computers\"><input id=\"paired\" type=\"checkbox\" checked> Paired Bot chats</label>\n          <label title=\"Show alerts for offline paired computers\"><input id=\"offline-notices\" type=\"checkbox\"> Offline alerts</label>\n        </fieldset>\n      </div>\n      <input id=\"search\"");
    const search = '<input id="search" type="search" aria-label="Find sessions" placeholder="Find sessions">';
    source = replaceOne(source, '      ' + search,
      '      <div class="search-row">\n        ' + search + '\n' +
      '        <label><input id="unread-only" type="checkbox"> Unread only</label>\n      </div>');
    source = replaceOne(source, '      <main id="board">', '      <p id="offline-alert" role="status" hidden></p>\n      <main id="board">');
    source = replaceOne(source, '          <label><input id="show-connections" type="checkbox" checked> Show connections</label>',
      '          <label><input id="show-connections" type="checkbox" checked> Show connections</label>\n          <label><input id="show-tooltip" type="checkbox" checked> Show tooltip</label>');
    return replaceOne(source.replaceAll('Session Deck', 'Session Deck Plus'),
      'Time range for completed sessions and inactive bots',
      'Per session: last message, then status or creation time. No time? Choose All. Working, Waiting and Needs You bypass time limits.');
  }
  if (name === 'dots.css') {
    source = replaceOne(source, '#settings-options {\n  --check-fill:', '#filters {\n  --check-fill:');
    source = replaceOne(source, '  display: grid;\n  gap: 10px;', '}\n#settings-options {\n  display: grid;\n  gap: 10px;');
    source = source.replaceAll('.settings-group input', '#filters label input')
      .replaceAll('.settings-group label:has(input', '#filters label:has(input');
    source = replaceOne(source, '.settings-group label {',
      '.search-row { display: flex; align-items: center; gap: 8px; }\n' +
      '.search-row label { flex: none; white-space: nowrap; font-size: 13px; }\n' +
      '.search-row label, .settings-group label {');
    return replaceOne(source, '.light-button { --light:',
      '.light-button { user-select: none; --light:') +
      '\n.language-row { display: flex; align-items: center; gap: 6px; padding-inline: 4px; min-width: 0; }\n' +
      '.language-row select { flex: 1 1 0; min-width: 0; }\n' +
      '#offline-alert { margin: 0 0 6px; color: var(--orca-muted-foreground, GrayText); }' +
      '\n.session-name[data-origin] { text-align: left; line-height: 14px; }\n' +
      '.session-name[data-origin]::before { content: attr(data-origin); display: block; font-size: 10px; opacity: .8; overflow: hidden; text-overflow: ellipsis; }\n';
  }
  if (name === 'bot-layout.ts') {
    source = replaceOne(source, '  if (row.terminalId || row.titleExact) return row;',
      '  if (row.terminalId || ("terminalPane" in row && row.terminalPane === true) || row.titleExact) return row;');
    return replaceOne(source, 'const bots = rows.filter((row) => !row.terminalId &&',
      'const bots = rows.filter((row) => !row.terminalId && !("terminalPane" in row && row.terminalPane === true) &&');
  }
  if (name === 'light-visuals.ts') {
    const start = source.indexOf('export const DEFAULT_CONTROLS = ');
    const end = source.indexOf('const titleOrder = ', start);
    if (start < 0 || end < 0) throw Error('Classic settings source drift.');
    return source.slice(0, start) + 'export { DEFAULT_CONTROLS, readControls } from "./filter-settings";\n' + source.slice(end);
  }
  if (name === 'inactive-bots.ts') {
    source = replaceOne(source, 'groups.set(row.botId, [...(groups.get(row.botId) || []), row]);',
      '{ const key = JSON.stringify([row.hostId, row.botId]); groups.set(key, [...(groups.get(key) || []), row]); }');
    source = replaceOne(source, 'bots.some(bot => bot.workspaceId === row.workspaceId)', 'bots.some(bot => bot.hostId === row.hostId && bot.workspaceId === row.workspaceId)');
    source = 'import { timeRangeStart } from "./filter-settings";\n' + source;
    const start = source.indexOf('  let threshold: number;');
    const end = source.indexOf('  const result = new Set<string>();', start);
    if (start < 0 || end < 0) throw Error('Classic inactivity source drift.');
    return source.slice(0, start) + '  const threshold = timeRangeStart(window, now);\n  if (threshold === null) return new Set();\n' + source.slice(end);
  }
  if (name === 'model.ts') {
    const start = source.indexOf('export function visibleSessions(');
    const end = source.indexOf('export function counts(');
    if (start < 0 || end <= start) throw Error('Classic visibility source drift.');
    return source.slice(0, start) + 'export { visibleSessions } from "./session-window";\n' + source.slice(end);
  }
  if (name === 'inventory-view.ts') return replaceOne(source, 'Local open / observed sessions; excludes saved Bot history.', 'Local sessions and paired Bot chats. Saved history excluded.');
  if (name !== 'dots.ts') return source;
  source = replaceOne(source, 'const filters = element("filters", "form");',
    `const filters = element("filters", "form");
const paired = element("paired", "input");
const offlineNotices = element("offline-notices", "input");
const offlineAlert = element("offline-alert", "p");`);
  source = replaceOne(source, '  board.dataset.layout = layout.value;',
    `  offlineNotices.disabled = !paired.checked;
  if (snapshot && !paired.checked && (snapshot.offlineDevices?.length || snapshot.sessions.some(row => row.hostId?.startsWith("runtime:")))) {
    snapshot = { ...snapshot, sessions: snapshot.sessions.filter(row => !row.hostId?.startsWith("runtime:")), offlineDevices: [] };
  }
  const offline = offlineNotices.checked && !snapshot?.error ? snapshot?.offlineDevices : null;
  offlineAlert.textContent = offline?.length ? offline.join(", ") + ": offline or unavailable. Retrying automatically." : "";
  offlineAlert.hidden = !offlineAlert.textContent;
  board.dataset.layout = layout.value;`);
  source = replaceOne(source, '    const value = await orca.plugin.request("deck.get", { refresh: force });',
    '    const value = await orca.plugin.request("deck.paired", { refresh: force, paired: paired.checked });');
  source = replaceOne(source, '  const saved = readControls(JSON.parse(localStorage.getItem(preferencesKey) || "null"));',
    `  const controls = JSON.parse(localStorage.getItem(preferencesKey) || "null");
  paired.checked = controls?.paired !== false;
  offlineNotices.checked = controls?.offlineNotices === true;
  const saved = readControls(controls);`);
  source = replaceOne(source, '    showNames: showNames.checked, showConnections: showConnections.checked,',
    '    paired: paired.checked, offlineNotices: offlineNotices.checked,\n    showNames: showNames.checked, showConnections: showConnections.checked,');
  source = replaceOne(source, 'refresh.addEventListener("click", () => {',
    'paired.addEventListener("change", () => void readDeck(true));\nrefresh.addEventListener("click", () => {');
  source = 'import { automaticAvatar, reconcileAvatars } from "./automatic-avatar";\n' + source;
  source = replaceOne(source, '  const ids = new Set(rows.map(row => row.id));',
    '  reconcileAvatars(rows.filter(row => botIds.has(row.id)));\n  const ids = new Set(rows.map(row => row.id));');
  source = replaceOne(source, '  const regular = visibleSessions(group.sessions, state.value, completed.value, Date.now());\n  const visibleBots = visibleSessions(group.bots, state.value, "all", Date.now());',
    '  const now = Date.now();\n  const regular = visibleSessions(group.sessions, state.value, completed.value, now);\n  const visibleBots = visibleSessions(group.bots, state.value, completed.value, now);');
  source = replaceOne(source, 'document.addEventListener("visibilitychange", readCurrentSession);',
    'function updateWindow() {\n' +
    '  if (!document.hidden && !panelClosed && !["all", "hide"].includes(completed.value)) render();\n' +
    '}\nconst windowTimer = setInterval(updateWindow, 15000);\n' +
    'document.addEventListener("visibilitychange", updateWindow);\n' +
    'document.addEventListener("visibilitychange", readCurrentSession);');
  source = replaceOne(source, '  clearInterval(currentTimer);',
    '  reconcileAvatars([]);\n  clearInterval(currentTimer);\n  clearInterval(windowTimer);\n  document.removeEventListener("visibilitychange", updateWindow);');
  source = replaceOne(source, '    light.label.textContent = lightTitle(row);',
    '    light.label.textContent = lightTitle(row);\n    if (row.remoteLabel) light.label.dataset.origin = row.remoteLabel; else delete light.label.dataset.origin;');
  source = replaceOne(source, 'setAttribute("aria-label", `${lightTitle(row)} —',
    'setAttribute("aria-label", `${row.remoteLabel ? row.remoteLabel + " · " : ""}${lightTitle(row)} —');
  source = replaceOne(source, 'botLayout.filter(bot => bot.homeWorkspaceId === row.workspaceId)', 'botLayout.filter(bot => row.hostId === "local" && bot.homeWorkspaceId === row.workspaceId)');
  source = replaceOne(source, '    const source = isBot && sources.size === 1 ? [...sources][0] : null;',
    '    const automatic = isBot ? automaticAvatar(row, () => { if (!panelClosed) render(); }) : null;\n' +
    '    const manual = isBot && row.status !== "offline" && sources.size === 1 ? [...sources][0] : null;\n' +
    '    const source = automatic ?? manual;');
  source = replaceOne(source, '      avatar.addEventListener("error", () => avatar.remove(), { once: true });',
    '      avatar.addEventListener("error", () => {\n' +
    '        if (automatic && manual && avatar.getAttribute("src") === automatic) avatar.src = manual; else avatar.remove();\n' +
    '      });');
  source = replaceOne(source, '{ id: row.id }, { signal: request.controller.signal, timeoutMs: 30000 }',
    '{ id: row.id, reviewTurn: row.stateChangedAt }, { signal: request.controller.signal, timeoutMs: 30000 }');
  source = replaceOne(source, '  feedback.hidden = true;\n  try {',
    '  feedback.dataset.failed = "false";\n  feedback.textContent = "Opening session…";\n  feedback.hidden = false;\n  try {');
  source = replaceOne(source, '    void readCurrentSession();\n    feedbackTimer =',
    '    if (feedback.dataset.failed === "true") void readDeck(true);\n    else void readCurrentSession();\n    feedbackTimer =');
  source = replaceOne(source, '  const action = row.status === "offline"',
    '  const action = pendingOpen?.id === row.id ? "Opening session…" : row.status === "offline"');
  source = replaceOne(source, 'async function readDeck(force: boolean) {',
    'function requestFailure(error: unknown, fallback: string): string {\n' +
    '  const code = (error as { code?: unknown } | null)?.code;\n' +
    '  if (code === "timeout") return fallback + " Orca timed out; refresh to check the current state.";\n' +
    '  if (code === "unavailable" || code === "unknown_method") return fallback + " The Orca worker is unavailable (" + code + ").";\n' +
    '  return fallback + (typeof code === "string" && /^[a-z_]{1,32}$/.test(code) ? " (" + code + ")" : "");\n' +
    '}\nasync function readDeck(force: boolean) {');
  source = replaceOne(source, '  } catch {\n    if (revision === requestedAt) {\n      noticeError = "Session Deck worker unavailable.";',
    '  } catch (error) {\n    if (revision === requestedAt) {\n      noticeError = requestFailure(error, "Could not load the session list.");');
  source = replaceOne(source, '  } catch {\n    if (pendingOpen !== request || panelClosed) return;\n    feedback.textContent = "Navigation was not confirmed.";',
    '  } catch (error) {\n    if (pendingOpen !== request || panelClosed) return;\n    feedback.textContent = requestFailure(error, "Navigation was not confirmed.");');
  source = replaceOne(source, '    ? "Click to focus this terminal" : row.tabId ? "Click to activate this tab" : "Tab activation unavailable";',
    '    ? "Click to focus this terminal" : "terminalPane" in row && row.terminalPane === true ? "Exact terminal focus unavailable"\n' +
    '      : row.navigation === "bot" ? "Click to request Bot chat focus"\n' +
    '        : "canReopenChat" in row && row.canReopenChat === true ? "Click to reopen this chat"\n' +
    '          : row.navigation === "workspace" || snapshot?.hostApiOnly ? "Click to open the workspace; select the chat in Orca"\n' +
    '            : row.tabId ? (row.status === "unknown" ? "No confirmed activity · Click to activate this tab" : "Click to activate this tab")\n' +
    '              : "No unique tab or verified saved chat · Click to recheck";');
  source = 'import { tooltipState } from "./tooltip-state";\n' + source;
  source = replaceOne(source, 'const showConnections = element("show-connections", "input");',
    'const showConnections = element("show-connections", "input");\nconst showTooltipSetting = element("show-tooltip", "input");');
  source = replaceOne(source, '  const { row, button } = light;',
    '  if (!showTooltipSetting.checked) { tooltip.hidden = true; return; }\n  const { row, button } = light;');
  source = replaceOne(source, '  const unread = row.unread === true ? "Unread" : row.unread === false ? "Read" : "Unread state unknown";\n  tooltip.textContent = `[${context}] ${row.title}\\n${row.botNeedsYou ? (row.status === "working" ? "Needs you · Working" : "Needs you") : statusLabel[row.status]} / ${unread}\\n${action}`;',
    '  tooltip.textContent = `[${context}] ${row.title}\\n${tooltipState(row)}\\n${action}`;');
  source = replaceOne(source, '  offlineNotices.checked = controls?.offlineNotices === true;',
    '  offlineNotices.checked = controls?.offlineNotices === true;\n  showTooltipSetting.checked = controls?.showTooltip !== false;');
  source = replaceOne(source, '    showNames: showNames.checked, showConnections: showConnections.checked,',
    '    showNames: showNames.checked, showConnections: showConnections.checked, showTooltip: showTooltipSetting.checked,');
  source = replaceOne(source, '    hideSleepingWorkers: hideSleepingWorkers.checked })); } catch { /* No new storage capability. */ }\n  render();',
    '    hideSleepingWorkers: hideSleepingWorkers.checked })); } catch { /* No new storage capability. */ }\n  if (!showTooltipSetting.checked) tooltip.hidden = true;\n  render();');
  source = replaceOne(source, 'const hideInactiveBots =',
    'const unreadOnly = element("unread-only", "input");\nconst hideInactiveBots =');
  source = replaceOne(source, '  const selected = snapshot.sessions',
    '  const selected = snapshot.sessions\n    .filter(row => !unreadOnly.checked || row.unread === true)');
  source = replaceOne(source, '  const saved = readControls(controls);',
    '  unreadOnly.checked = controls?.unreadOnly === true;\n  const saved = readControls(controls);');
  source = replaceOne(source, '    hideInactiveBots: hideInactiveBots.checked,',
    '    unreadOnly: unreadOnly.checked, hideInactiveBots: hideInactiveBots.checked,');
  source = 'import { panelLanguage } from "./language";\n' + source;
  source = replaceOne(source, "const deck = element",
    "const languageSelect = element(\"language\", \"select\");\nconst { t, sync } = panelLanguage(languageSelect, () => (orca as { locale?: string }).locale);\nconst deck = element");
  source = replaceOne(source, "${tooltipState(row)}\\n${action}",
    "${tooltipState(row, t)}\\n${t(action)}");
  source = replaceOne(source, "feedback.textContent = \"Opening session…\";",
    "feedback.textContent = t(\"Opening session…\");");
  source = replaceOne(source, "feedback.textContent = result.message;",
    "feedback.textContent = t(result.message);");
  source = replaceOne(source, "offline.join(\", \") + \": offline or unavailable. Retrying automatically.\"",
    "offline.join(\", \") + t(\": offline or unavailable. Retrying automatically.\")");
  source = replaceOne(source, "noticeError || \"Loading sessions…\"",
    "t(noticeError || \"Loading sessions…\")");
  source = replaceOne(source, "${row.botNeedsYou ? (row.status === \"working\" ? \"Needs you · Working\" : \"Needs you\") : statusLabel[row.status]}${row.unread === true ? \" · Unread\" : row.unread === false ? \" · Read\" : \" · Unread unknown\"}",
    "${row.botNeedsYou ? t(\"Needs you\") + (row.status === \"working\" ? \" · \" + t(\"Working\") : \"\") : t(statusLabel[row.status])} · ${t(row.unread === true ? \"Unread\" : row.unread === false ? \"Read\" : \"Unread unknown\")}");
  source = replaceOne(source, "error || (rows.length === 0 ? \"No sessions match these filters.\" : \"\")",
    "t(error || (rows.length === 0 ? \"No sessions match these filters.\" : \"\"))");
  source = replaceOne(source, "`${rows.length} / ${info.total} sessions`",
    "t(`${rows.length} / ${info.total} sessions`)");
  source = replaceOne(source, "`${info.filtered} filtered`",
    "t(`${info.filtered} filtered`)");
  source = replaceOne(source, "`${info.limited} over display limit`",
    "t(`${info.limited} over display limit`)");
  source = replaceOne(source, "\"Refreshing…\"",
    "t(\"Refreshing…\")");
  source = replaceOne(source, "refreshed ? \"Refreshed\" : \"Refresh failed\"",
    "t(refreshed ? \"Refreshed\" : \"Refresh failed\")");
  source = replaceOne(source, "textContent = label;",
    "textContent = t(label);");
  source = replaceOne(source, "textContent = value;",
    "textContent = t(value);");
  source = replaceOne(source, "textContent = note;",
    "textContent = t(note);");
  source = replaceOne(source, "  if (code === \"timeout\") return fallback + \" Orca timed out; refresh to check the current state.\";",
    "  fallback = t(fallback);\n  if (code === \"timeout\") return fallback + t(\" Orca timed out; refresh to check the current state.\");");
  source = replaceOne(source, "\" The Orca worker is unavailable (\" + code + \").\"",
    "t(\" The Orca worker is unavailable\") + \" (\" + code + \").\"");
  source = replaceOne(source, "const currentTimer = setInterval(() => { void readCurrentSession(); }, 1500);",
    "function updateLanguage() {\n  if (!sync()) return;\n  feedback.hidden = true;\n  refreshStatus.textContent = refresh.dataset.state === \"busy\" ? t(\"Refreshing…\") : \"\";\n  hideTooltip();\n  render();\n}\nlanguageSelect.addEventListener(\"change\", updateLanguage);\nconst currentTimer = setInterval(() => { updateLanguage(); void readCurrentSession(); }, 1500);");
  // Keep the original failure so a language switch can re-render it.
  source = replaceOne(source, 'let noticeError = "";', 'let noticeError: (() => string) | undefined;');
  source = replaceOne(source, 'noticeError = "";', 'noticeError = undefined;');
  source = replaceOne(source, 'noticeError = requestFailure', 'noticeError = () => requestFailure');
  source = source.replaceAll('noticeError ||', 'noticeError?.() ||');
  return source;
}
if (mode === '--check') {
  const locked = JSON.parse(readFileSync(lockUrl, 'utf8'));
  if (locked.upstream !== ORIGINAL || locked.privateOverlaySha256 !== hash(readFileSync(privateOverlay)) || JSON.stringify(Object.keys(locked.files)) !== JSON.stringify(files))
    throw Error('Unexpected classic panel snapshot.');
  for (const name of files)
    if (hash(readFileSync(new URL(name, panel))) !== locked.files[name]) throw Error('Classic panel drift: ' + name);
} else if (mode === '--sync' || mode === '--verify-source') {
  if (!checkout) throw Error('Pass a checkout containing Session Deck v0.1.3');
  const manifest = { upstream: ORIGINAL, privateOverlaySha256: hash(readFileSync(privateOverlay)), files: {} };
  // Recreate only presentation sources; no private checkout or profile is needed.
  // The overlay captures be4b5d7 plus its subsequent, unreleased UI fixes.
  const staging = mkdtempSync(join(tmpdir(), 'session-deck-panel-'));
  try {
    mkdirSync(join(staging, 'src'));
    for (const name of oldFiles) {
      const source = execFileSync('git', ['-C', checkout, 'show', ORIGINAL + ':src/' + name]);
      writeFileSync(join(staging, 'src', name), source);
    }
    execFileSync('git', ['apply', '--unidiff-zero', '--whitespace=nowarn', fileURLToPath(privateOverlay)], { cwd: staging });
    mkdirSync(fileURLToPath(panel), { recursive: true });
    for (const name of files) {
      const output = organizePanel(name, render(name, readFileSync(join(staging, 'src', name), 'utf8')), replaceOne);
      const dest = new URL(name, panel);
      if (mode === '--sync') writeFileSync(dest, output);
      else if (readFileSync(dest, 'utf8') !== output) throw Error('Unexpected edit in classic panel: ' + name);
      manifest.files[name] = hash(output);
    }
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
  const encoded = JSON.stringify(manifest, null, 2) + '\n';
  if (mode === '--sync') writeFileSync(lockUrl, encoded);
  else if (readFileSync(lockUrl, 'utf8') !== encoded) throw Error('Classic panel lock drift');
} else {
  throw Error('Expected --check, --sync or --verify-source');
}

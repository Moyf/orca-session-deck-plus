// Reproduce the Plus presentation from the historical v0.1.3 directory source.
// No worker, transport, credential file, or historical bundle is imported here.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ORIGINAL = 'a03f66cecb53a4c53b9e23f3045ae0ab665afdd7';
const files = ['bot-layout.ts', 'dots.css', 'dots.html', 'dots.ts', 'inventory-view.ts', 'light-visuals.ts', 'model.ts'];
const panel = new URL('../src/plus/classic/', import.meta.url);
const lockUrl = new URL('../classic-panel.lock.json', import.meta.url);
const [mode = '--check', checkout] = process.argv.slice(2);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
function replaceOne(text, old, replacement) {
  if (text.split(old).length !== 2) throw Error('Classic panel source drift.');
  return text.replace(old, () => replacement);
}
function render(name, source) {
  if (name === 'dots.html') return source.replaceAll('Session Deck', 'Session Deck Plus');
  if (name === 'dots.css') return replaceOne(source, '.light-button { --light:',
    '.light-button { user-select: none; --light:');
  if (name === 'bot-layout.ts') {
    source = replaceOne(source, '  if (row.terminalId || row.titleExact) return row;',
      '  if (row.terminalId || ("terminalPane" in row && row.terminalPane === true) || row.titleExact) return row;');
    return replaceOne(source, 'const bots = rows.filter((row) => !row.terminalId &&',
      'const bots = rows.filter((row) => !row.terminalId && !("terminalPane" in row && row.terminalPane === true) &&');
  }
  if (name !== 'dots.ts') return source;
  source = 'import { automaticAvatar } from "./automatic-avatar";\n' + source;
  source = replaceOne(source, '    const source = isBot && sources.size === 1 ? [...sources][0] : null;',
    '    const automatic = isBot ? automaticAvatar(row, () => { if (!panelClosed) render(); }) : null;\n' +
    '    const manual = isBot && sources.size === 1 ? [...sources][0] : null;\n' +
    '    const source = automatic ?? manual;');
  source = replaceOne(source, '      avatar.addEventListener("error", () => avatar.remove(), { once: true });',
    '      avatar.addEventListener("error", () => {\n' +
    '        if (automatic && manual && avatar.getAttribute("src") === automatic) avatar.src = manual; else avatar.remove();\n' +
    '      });');
  source = replaceOne(source, '{ id: row.id }, { signal: request.controller.signal, timeoutMs: 30000 }',
    '{ id: row.id, reviewTurn: row.stateChangedAt }, { signal: request.controller.signal, timeoutMs: 30000 }');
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
  return replaceOne(source, '    ? "Click to focus this terminal" : row.tabId ? "Click to activate this tab" : "Tab activation unavailable";',
    '    ? "Click to focus this terminal" : "terminalPane" in row && row.terminalPane === true ? "Exact terminal focus unavailable"\n' +
    '      : row.navigation === "bot" ? "Click to request Bot chat focus"\n' +
    '        : "canReopenChat" in row && row.canReopenChat === true ? "Click to reopen this chat"\n' +
    '          : row.navigation === "workspace" || snapshot?.hostApiOnly ? "Click to open the workspace; select the chat in Orca"\n' +
    '            : row.tabId ? "Click to activate this tab" : "Exact chat navigation unavailable";');
}
if (mode === '--check') {
  const locked = JSON.parse(readFileSync(lockUrl, 'utf8'));
  if (locked.upstream !== ORIGINAL || JSON.stringify(Object.keys(locked.files)) !== JSON.stringify(files))
    throw Error('Unexpected classic panel snapshot.');
  for (const name of files)
    if (hash(readFileSync(new URL(name, panel))) !== locked.files[name]) throw Error('Classic panel drift: ' + name);
} else if (mode === '--sync' || mode === '--verify-source') {
  if (!checkout) throw Error('Pass a checkout containing Session Deck v0.1.3');
  const manifest = { upstream: ORIGINAL, files: {} };
  mkdirSync(fileURLToPath(panel), { recursive: true });
  for (const name of files) {
    const source = execFileSync('git', ['-C', checkout, 'show', `${ORIGINAL}:src/${name}`], { encoding: 'utf8' });
    const output = render(name, source);
    const dest = new URL(name, panel);
    if (mode === '--sync') writeFileSync(dest, output);
    else if (readFileSync(dest, 'utf8') !== output) throw Error('Unexpected edit in classic panel: ' + name);
    manifest.files[name] = hash(output);
  }
  const encoded = JSON.stringify(manifest, null, 2) + '\n';
  if (mode === '--sync') writeFileSync(lockUrl, encoded);
  else if (readFileSync(lockUrl, 'utf8') !== encoded) throw Error('Classic panel lock drift');
} else {
  throw Error('Expected --check, --sync or --verify-source');
}

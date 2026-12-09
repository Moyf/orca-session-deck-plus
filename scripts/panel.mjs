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
  if (name !== 'dots.ts') return source;
  source = replaceOne(source, '{ id: row.id }, { signal: request.controller.signal, timeoutMs: 30000 }',
    '{ id: row.id, reviewTurn: row.stateChangedAt }, { signal: request.controller.signal, timeoutMs: 30000 }');
  return replaceOne(source, '    ? "Click to focus this terminal" : row.tabId ? "Click to activate this tab" : "Tab activation unavailable";',
    '    ? "Click to focus this terminal" : row.navigation === "bot" ? "Click to request Bot chat focus"\n' +
    '      : row.navigation === "workspace" || snapshot?.hostApiOnly ? "Click to open the workspace; select the chat in Orca"\n' +
    '        : row.tabId ? "Click to activate this tab" : "Tab activation unavailable";');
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

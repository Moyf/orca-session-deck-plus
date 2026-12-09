// Brand only the HTML shell. The component implementation is always the pinned directory source.
import { readFileSync, writeFileSync } from 'node:fs';
const at = rel => new URL(rel, import.meta.url);
const html = readFileSync(at('../src/dots.html'), 'utf8')
 .replaceAll('Session Deck', 'Session Deck Plus');
if (process.argv[2] === '--check') {
  if (readFileSync(at('../src/dots-plus.html'), 'utf8') !== html) throw Error('Panel shell is stale: run node scripts/panel.mjs');
} else writeFileSync(at('../src/dots-plus.html'), html);

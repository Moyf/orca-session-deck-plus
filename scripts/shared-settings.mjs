import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const source = 'src/filter-settings.ts';
const root = new URL('../', import.meta.url);
const file = new URL(source, root);
const lock = new URL('shared-settings.lock.json', root);
const repository = 'Moyf/orca-session-deck';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const [mode = 'verify', checkout, ref] = process.argv.slice(2);

if (mode === 'verify') {
  const pinned = JSON.parse(readFileSync(lock));
  if (pinned.repository !== repository || !/^[a-f0-9]{40}$/.test(pinned.commit) ||
      pinned.path !== source || pinned.sha256 !== hash(readFileSync(file))) {
    throw Error('Shared settings pin or content drift.');
  }
  console.log('Shared settings verified: ' + pinned.commit);
} else if (mode === 'sync') {
  if (!checkout || !/^[a-f0-9]{40}$/.test(ref ?? '')) throw Error('Pass the Public checkout and full reviewed commit SHA.');
  const read = path => execFileSync('git', ['-C', checkout, 'show', ref + ':' + path], { maxBuffer: 64 * 1024 });
  const manifest = JSON.parse(read('shared-core.json'));
  if (manifest.schemaVersion !== 1 || !manifest.files.includes(source)) throw Error('Public shared manifest does not export settings.');
  const bytes = read(source);
  writeFileSync(file, bytes);
  writeFileSync(lock, JSON.stringify({ repository, commit: ref, path: source, sha256: hash(bytes) }, null, 2) + '\n');
} else throw Error('Expected sync or verify.');


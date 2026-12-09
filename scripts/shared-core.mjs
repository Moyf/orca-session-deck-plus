import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const lock = resolve(root, 'shared-core.lock.json');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const [mode = 'verify', checkout, ref] = process.argv.slice(2);
const safe = name => /^src\/[a-z][a-z0-9-]*\.(?:ts|html|css|cjs|d\.cts)$/.test(name) && name !== 'src/worker.ts';
if (mode === 'sync') {
  if (!checkout || !/^[a-f\d]{40}$/.test(ref ?? '')) throw Error('Pass a directory-edition checkout and its full reviewed commit SHA.');
  const get = name => execFileSync('git', ['-C', resolve(checkout), 'show', ref + ':' + name], {maxBuffer: 2**20});
  const m = JSON.parse(get('shared-core.json'));
  const files = [...m.files, ...m.directoryAdapterFiles];
  if (m.schemaVersion !== 1 || !files.length || !files.every(safe) || new Set(files).size !== files.length) throw Error('Unsupported shared manifest.');
  const hashes = {};
  for (const file of files.sort()) {
    const bytes = get(file); hashes[file] = digest(bytes);
    mkdirSync(dirname(resolve(root, file)), {recursive:true}); writeFileSync(resolve(root, file), bytes);
  }
  writeFileSync(lock, JSON.stringify({repository:'Moyf/orca-session-deck', commit:ref, files:hashes},null,2)+'\n');
} else if (mode === 'verify') {
  const m = JSON.parse(readFileSync(lock));
  if (m.repository !== 'Moyf/orca-session-deck' || !/^[a-f\d]{40}$/.test(m.commit) || !Object.keys(m.files).length) throw Error('Invalid core lock');
  for (const [file, sha] of Object.entries(m.files)) {
    if (!safe(file) || digest(readFileSync(resolve(root, file))) !== sha) throw Error('Shared file drift: '+file);
  }
  console.log('Shared core verified: '+m.commit);
} else throw Error('Expected sync or verify');

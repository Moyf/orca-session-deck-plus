'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(require.resolve('../src/plus/desktop.cjs'), 'utf8');

function host(win, mode, install, version = '1.4.320') {
  const paths = win ? path.win32 : path.posix;
  const root = install ?? (win ? 'C:\\Apps\\Orca' : '/Applications/Orca.app/Contents');
  const profile = win ? 'C:\\Profile' : '/profile';
  const resources = paths.join(root, win ? 'resources' : 'Resources');
  const app = paths.join(root, win ? 'Orca.exe' : 'MacOS/Orca');
  const entry = paths.join(resources, 'app.asar.unpacked/out/main/plugin-host-entry.js');
  const runtime = win ? 'orca-runtime.exe' : 'orca-runtime';
  const bun = mode !== 'electron';
  const execPath = !bun ? app : mode === 'bundled' ? paths.join(resources, 'runtime/bun-aot', runtime)
    : paths.join(profile, 'runtime/bun-aot', version, runtime);
  const proc = { platform: win ? 'win32' : 'darwin', arch: 'x64', execPath, connected: true,
    send() {}, cwd: () => paths.dirname(app), argv: ['worker', bun ? 'plugin-host-entry' : entry],
    versions: bun ? { bun: '1.4.4' } : { node: '22' },
    env: { ORCA_APP_RESOURCES_PATH: resources, ORCA_USER_DATA_PATH: profile } };
  const main = { main: win ? 'B:/~BUN/root/orca-runtime.exe' : '/$bunfs/root/orca-runtime' };
  const links = new Set(), missing = new Set();
  const deps = { 'node:path': paths, 'node:fs': {
    existsSync: f => f === entry && !missing.has(f),
    statSync: f => ({isFile: () => !missing.has(f), isDirectory: () => f === profile}) },
    './metadata.cjs': {localAbsolute: v => typeof v === 'string' && paths.isAbsolute(v) && !/^[/\\]{2}/.test(v),
      safePath: f => !links.has(f)} };
  const module = { exports: {} };
  vm.runInNewContext(source, { module, process: proc, Bun: main, require: id => deps[id] });
  return { read: module.exports.desktopResources, deps, proc, main, resources, entry, app, links, missing, profile, paths };
}

for (const win of [true, false]) for (const mode of ['electron', 'bundled', 'download']) {
  test((win ? 'Windows ' : 'macOS ') + mode + ' requires physical packaged files and the plugin IPC child', () => {
    const h = host(win, mode);
    assert.equal(h.read(), h.resources);
    for (const f of [h.proc.execPath, h.app, h.entry, h.profile, h.paths.join(h.resources, 'app.asar')]) {
      h.links.add(f);
      assert.equal(h.read(), null);
      h.links.clear();
    }
    h.missing.add(h.entry);
    assert.equal(h.read(), null);
    h.missing.clear();
    h.proc.connected = false;
    assert.equal(h.read(), null);
    h.proc.connected = true;
    h.proc.argv[1] = 'daemon-entry';
    assert.equal(h.read(), null);
  });
  if (mode === 'electron') continue;
  test((win ? 'Windows ' : 'macOS ') + mode + ' rejects forged runtime and resource combinations', () => {
    for (const change of [
      h => { h.proc.execPath = h.paths.join(h.profile, h.paths.basename(h.proc.execPath)); },
      h => { h.proc.execPath += win ? '.cmd' : '.exe'; },
      h => { h.main.main = '/tmp/worker.js'; },
      h => { h.proc.arch = 'ia32'; },
      h => { h.proc.platform = 'linux'; },
      h => { h.proc.versions = {}; },
      h => { h.proc.cwd = () => h.profile; },
      h => { h.proc.env.ORCA_APP_RESOURCES_PATH = h.paths.join(h.profile, 'resources'); },
      h => { h.proc.env.ORCA_APP_RESOURCES_PATH = '//server/resources'; },
      h => { h.proc.env.ORCA_APP_RESOURCES_PATH = '../resources'; },
      h => { h.links.add(h.resources); },
      h => { delete h.proc.env.ORCA_USER_DATA_PATH; }
    ]) {
      const h = host(win, mode);
      change(h);
      assert.equal(h.read(), null, String(change));
    }
  });
}
test('legacy macOS helper resolves the outer application', () => {
  const h = host(false, 'electron');
  h.proc.execPath = '/Applications/Orca.app/Contents/Frameworks/Orca Helper.app/Contents/MacOS/Orca Helper';
  assert.equal(h.read(), h.resources);
});

test('CLI and mascot resolve only through the verified desktop, never beside the downloaded runtime', () => {
  const h = host(true, 'download');
  const files = [];
  const deps = {
    'node:path': h.paths, 'node:child_process': {}, 'node:crypto': require('node:crypto'),
    './desktop.cjs': {desktopResources:h.read}, './bot-avatar.cjs': {},
    './metadata.cjs': {safePath:f=>!h.links.has(f)},
    'node:fs': {
      statSync: f => ({isFile:()=>true, size:8}),
      readdirSync: dir => { files.push(dir); return ['A1-abcdefgh.webp']; },
      readFileSync: f => { files.push(f); return Buffer.from('fixture'); }
    }
  };
  function load(name) {
    const module = {exports:{}};
    vm.runInNewContext(fs.readFileSync(require.resolve('../src/plus/' + name), 'utf8'),
      {module, process:h.proc, require:id=>deps[id]});
    return module.exports;
  }
  const {packagedCli} = load('navigation.cjs');
  const {readDesktopMascot} = load('paired-bots.cjs');
  const cli = h.paths.join(h.resources,'bin/orca.exe');
  const dir = h.paths.join(h.resources,'app.asar.unpacked/out/renderer/assets');
  assert.equal(packagedCli(),cli);
  assert.match(readDesktopMascot('A1'),/^data:image\/webp;base64,/);
  assert.deepEqual(files,[dir,h.paths.join(dir,'A1-abcdefgh.webp')]);
  h.links.add(cli);
  h.links.add(dir);
  assert.equal(packagedCli(),null);
  assert.equal(readDesktopMascot('A1'),null);
  assert.equal(files.length,2);
  h.links.clear();
  h.proc.connected = false;
  assert.equal(packagedCli(),null);
  assert.equal(readDesktopMascot('A1'),null);
});

for (const win of [true, false]) test('Electron ASAR overlay requires a physical regular archive on ' + (win ? 'Windows' : 'macOS'), () => {
  const h = host(win, 'electron');
  h.proc.versions.electron = '45.6.1';
  const archive = h.paths.join(h.resources, 'app.asar');
  const overlay = h.deps['node:fs'];
  const stat = overlay.statSync;
  overlay.statSync = f => f === archive ? { isFile: () => false, isDirectory: () => true } : stat(f);
  assert.equal(h.read(), null);
  const raw = h.deps['original-fs'] = { statSync: stat, lstatSync: stat, realpathSync: { native: f => f } };
  assert.equal(h.read(), h.resources);
  h.links.add(archive);
  assert.equal(h.read(), null);
  h.links.clear();
  raw.realpathSync.native = () => h.app;
  assert.equal(h.read(), null);
  raw.realpathSync.native = f => f;
  raw.lstatSync = () => ({ isFile: () => false });
  assert.equal(h.read(), null);
  raw.lstatSync = stat;
  h.missing.add(archive);
  assert.equal(h.read(), null);
});

const windowsSource = fs.readFileSync(require.resolve('../src/plus/windows-desktop.cjs'), 'utf8');
function runtimeHost(mode, root, version) {
  const h = host(true, mode, root, version);
  h.proc.ppid = 71;
  h.proc.cwd = () => h.paths.dirname(h.proc.execPath);
  const state = { image: h.app, DisplayName: 'Orca', DisplayVersion: version, DisplayIcon: h.app + ',0' };
  const kernel = {
    OpenProcess: (_, inherit, pid) => !inherit && pid === 71 ? 42 : null,
    QueryFullProcessImageNameW(handle, flags, buf, size) {
      if (!state.image) return 0;
      buf.write(state.image, 'utf16le');
      size[0] = state.image.length;
      return 1;
    },
    CloseHandle: () => 1
  };
  const registry = { RegGetValueW(hive, key, name, flags, type, buf, size) {
    if (hive !== -2147483646n || flags !== 0x20002) return 2;
    const value = state[name.toString('utf16le').slice(0,-1)];
    if (!value) return 2;
    size[0] = buf.write(value + '\0', 'utf16le');
    return 0;
  }};
  const module = { exports: {} };
  vm.runInNewContext(windowsSource, { module, Buffer, process: h.proc, require: id => {
    assert.equal(id, 'bun:ffi');
    return { dlopen: dll => ({ symbols: dll === 'kernel32.dll' ? kernel : registry }) };
  }});
  h.deps['./windows-desktop.cjs'] = module.exports;
  return { ...h, state };
}

for (const mode of ['bundled', 'download']) {
  test('Windows runtime cwd validates ' + mode + ' installs across versions and drives', () => {
    for (const [root, version] of [['D:\\Program Files\\Orca','1.4.321'], ['E:\\工具\\Orca','2.15.7']]) {
      const h = runtimeHost(mode, root, version);
      h.state.DisplayIcon = '"' + h.app.toUpperCase() + '",0';
      assert.equal(h.read(), h.resources);
      h.state.image = null;
      assert.equal(h.read(), null);
    }
  });
  test('Windows runtime cwd rejects untrusted ' + mode + ' combinations', () => {
    for (const change of [
      h => { h.state.image = 'D:\\Other\\Orca.exe'; },
      h => { h.state.DisplayIcon = h.app + '.other,0'; },
      h => { h.state.DisplayName = 'Other'; },
      h => { h.state.DisplayVersion = 'bad'; },
      h => { h.proc.ppid = 72; },
      h => { h.proc.cwd = () => h.profile; },
      h => { h.proc.env.ORCA_APP_RESOURCES_PATH = 'Z:\\Other\\resources'; },
      h => { h.links.add(h.proc.execPath); },
      h => { h.links.add(h.entry); },
      h => { h.proc.connected = false; },
      h => { h.proc.argv.push('extra'); },
      h => { h.deps['./windows-desktop.cjs'] = undefined; },
      ...(mode === 'download' ? [h => { h.state.DisplayVersion = '1.5.0'; }] : [])
    ]) {
      const h = runtimeHost(mode, 'D:\\Orca', '1.5.1');
      change(h);
      assert.equal(h.read(), null, String(change));
    }
  });
}

'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { safePath, localAbsolute } = require('./metadata.cjs');

// Orca v1.4.320 starts the worker in dirname(desktop.execPath). Its internal
// dispatcher replaces argv[1] with the child name, leaving Bun.main virtual.
// Never resolve executable code from an environment variable alone.
function desktopResources() {
  try {
    const win = process.platform === 'win32';
    if (!win && process.platform !== 'darwin') return null;
    const exe = process.execPath, profile = process.env.ORCA_USER_DATA_PATH;
    const physical = value => localAbsolute(value) && (!win || /^[a-z]:\\/i.test(value)) &&
      path.resolve(value) === value && safePath(value);
    const file = value => physical(value) && fs.statSync(value).isFile();
    if (!physical(profile) || !fs.statSync(profile).isDirectory() || !file(exe) ||
        process.connected !== true || typeof process.send !== 'function') return null;
    const same = (a, b) => win ? a.toLowerCase() === b.toLowerCase() : a === b;
    const bun = !!process.versions.bun;
    let resources, downloadedVersion;
    if (bun) {
      const main = globalThis.Bun?.main;
      if (!['x64', 'arm64'].includes(process.arch) || process.argv[1] !== 'plugin-host-entry' ||
          process.argv.length !== 2 || typeof main !== 'string' ||
          !(win ? /^(?:\\\\\?\\)?[A-Za-z]:[\\/](?:~BUN|\$bunfs)[\\/]/i : /^\/\$bunfs\//).test(main)) return null;
      resources = process.env.ORCA_APP_RESOURCES_PATH;
      if (!physical(resources)) return null;
      const name = win ? 'orca-runtime.exe' : 'orca-runtime';
      const version = path.basename(path.dirname(exe));
      if (!same(exe, path.join(resources, 'runtime/bun-aot', name))) {
        if (!/^\d+\.\d+\.\d+$/.test(version) ||
            !same(exe, path.join(profile, 'runtime/bun-aot', version, name))) return null;
        downloadedVersion = version;
      }
    } else {
      if (win) resources = path.join(path.dirname(exe), 'resources');
      else {
        const suffix = /\/Contents\/(?:MacOS\/Orca|Frameworks\/Orca Helper\.app\/Contents\/MacOS\/Orca Helper)$/;
        if (!suffix.test(exe)) return null;
        resources = exe.replace(suffix, '/Contents/Resources');
      }
    }
    // Electron's fs overlays an ASAR archive as a directory. Keep the path
    // checks and require a regular file in the physical filesystem as well.
    const archive = path.join(resources, 'app.asar');
    const archiveFs = !bun && process.versions.electron ? require('original-fs') : fs;
    const root = path.dirname(resources);
    const app = path.join(root, win ? 'Orca.exe' : 'MacOS/Orca');
    if (!same(path.basename(resources), win ? 'resources' : 'Resources') ||
        (!win && !root.endsWith('/Orca.app/Contents')) ||
        (!bun && win && !same(exe, app)) ||
        !file(app) || !physical(archive) || !archiveFs.statSync(archive).isFile() ||
        (archiveFs !== fs && (!archiveFs.lstatSync(archive).isFile() ||
          !same(archiveFs.realpathSync.native(archive), archive)))) return null;
    const unpacked = path.join(resources, 'app.asar.unpacked');
    const entries = ['plugin-host-entry.js', 'out/main/plugin-host-entry.js'].map(f => path.join(unpacked, f));
    if (!entries.some(entry => (bun || same(entry, process.argv[1])) && fs.existsSync(entry) && file(entry))) return null;
    if (bun) {
      // Older hosts use the desktop directory. New Windows hosts spawn in
      // dirname(program), which alone cannot establish the desktop location.
      const cwd = process.cwd();
      if (!same(cwd, path.dirname(app)) &&
          !(win && same(cwd, path.dirname(exe)) &&
            require('./windows-desktop.cjs').registeredDesktop(app, downloadedVersion))) return null;
    }
    return resources;
  } catch { return null; }
}
module.exports = { desktopResources };

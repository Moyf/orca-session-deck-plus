'use strict';

// The Windows installer registers Orca under the same uninstall key for
// per-user and machine-wide installs. Query the OS directly, without a shell,
// PATH lookup or an executable from the as-yet unverified resources folder.
const uninstall = 'Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\2b325ec9-0ed1-575f-ad70-e08307aee879';
const wide = text => Buffer.from(text + '\0', 'utf16le');
let system;

function windowsApi() {
  if (!system) {
    const { dlopen } = require('bun:ffi');
    const kernel = dlopen('kernel32.dll', {
      OpenProcess: { args: ['u32', 'i32', 'u32'], returns: 'ptr' },
      QueryFullProcessImageNameW: { args: ['ptr', 'u32', 'ptr', 'ptr'], returns: 'i32' },
      CloseHandle: { args: ['ptr'], returns: 'i32' }
    });
    const registry = dlopen('advapi32.dll', {
      RegGetValueW: { args: ['i64', 'ptr', 'ptr', 'u32', 'ptr', 'ptr', 'ptr'], returns: 'i32' }
    });
    system = { kernel, registry };
  }
  return system;
}

function parentImage(pid) {
  const api = windowsApi().kernel.symbols;
  const handle = api.OpenProcess(0x1000, 0, pid); // PROCESS_QUERY_LIMITED_INFORMATION
  if (!handle) return null;
  try {
    const chars = new Uint32Array([32768]);
    const buffer = Buffer.alloc(chars[0] * 2);
    if (!api.QueryFullProcessImageNameW(handle, 0, buffer, chars)) return null;
    return buffer.toString('utf16le', 0, chars[0] * 2);
  } finally { api.CloseHandle(handle); }
}

function value(hive, view, name) {
  const buffer = Buffer.alloc(4096);
  const size = new Uint32Array([buffer.length]);
  const status = windowsApi().registry.symbols.RegGetValueW(
    hive, wide(uninstall), wide(name), view | 2, null, buffer, size); // RRF_RT_REG_SZ
  if (status || size[0] < 2 || size[0] % 2 || size[0] > buffer.length) return null;
  return buffer.toString('utf16le', 0, size[0] - 2);
}

function registeredDesktop(app, version) {
  const pid = process.ppid;
  if (!Number.isSafeInteger(pid) || pid < 1 || pid > 0xffffffff ||
      parentImage(pid)?.toLowerCase() !== app.toLowerCase()) return false;
  // Sign-extended predefined HKEY_CURRENT_USER and HKEY_LOCAL_MACHINE handles.
  for (const hive of [-2147483647n, -2147483646n]) {
    for (const view of [0x10000, 0x20000]) {
      const icon = value(hive, view, 'DisplayIcon');
      if (!icon || ![app, '"' + app + '"'].some(s =>
        [s, s + ',0'].some(v => v.toLowerCase() === icon.toLowerCase()))) continue;
      const installed = value(hive, view, 'DisplayVersion');
      if (value(hive, view, 'DisplayName') === 'Orca' && installed &&
          /^\d+\.\d+\.\d+$/.test(installed) && (!version || installed === version)) return true;
    }
  }
  return false;
}
module.exports = { registeredDesktop };

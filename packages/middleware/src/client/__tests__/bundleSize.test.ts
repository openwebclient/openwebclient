import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PKG_ROOT = path.resolve(__dirname, '..', '..', '..');

async function collectFiles(dir: string, ext: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const out: string[] = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name === '__tests__' || entry.name === '__fixtures__') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await collectFiles(full, ext)));
    else if (entry.name.endsWith(ext)) out.push(full);
  }
  return out;
}

describe('middleware/client/bundleSize', () => {
  it('contains zero node:* imports in browser client and protocol sources', async () => {
    const clientSrc = await collectFiles(path.join(PKG_ROOT, 'src', 'client'), '.ts');
    const protocolSrc = await collectFiles(path.join(PKG_ROOT, 'src', 'protocol'), '.ts');
    for (const file of [...clientSrc, ...protocolSrc]) {
      const text = await fs.readFile(file, 'utf8');
      assert.equal(/from\s+['"]node:/.test(text), false, `Forbidden node: import in ${file}`);
    }
  });

  it('keeps compiled browser/TV SDK (client + protocol) <= 8 KB gzipped', async () => {
    const distClientDir = path.join(PKG_ROOT, 'dist', 'client');
    const distProtocolDir = path.join(PKG_ROOT, 'dist', 'protocol');
    const jsFiles = [
      ...(await collectFiles(distClientDir, '.js')),
      ...(await collectFiles(distProtocolDir, '.js')),
    ];
    assert.ok(jsFiles.length >= 4, 'Expected built dist/client and dist/protocol JS files');

    const buffers = await Promise.all(jsFiles.map((file) => fs.readFile(file)));
    const combined = Buffer.concat(buffers);
    const gzBytes = zlib.gzipSync(combined, { level: 9 }).length;
    assert.ok(
      gzBytes <= 8192,
      `Thin client + protocol gzipped size ${gzBytes} B exceeds 8192 B budget`,
    );
  });
});

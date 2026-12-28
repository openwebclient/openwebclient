import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import * as barrel from '@openwebclient/math';

describe('@openwebclient/math Wave-0 barrel & zero-dependency contract', () => {
  it('re-exports scalar, geometry, scroll, and stats symbols from root barrel', () => {
    assert.equal(typeof barrel.clamp, 'function');
    assert.equal(typeof barrel.directionalDistance, 'function');
    assert.equal(typeof barrel.computeVirtualWindowRange, 'function');
    assert.equal(typeof barrel.sampleBeta, 'function');
  });

  it('maintains zero runtime dependencies and zero @openwebclient/* source imports', () => {
    const pkgRoot = path.resolve(import.meta.dirname, '..', '..');
    const pkgJson: unknown = JSON.parse(fs.readFileSync(path.join(pkgRoot, 'package.json'), 'utf8'));
    assert.ok(typeof pkgJson === 'object' && pkgJson !== null);
    assert.deepEqual(Reflect.get(pkgJson, 'dependencies'), {});
    assert.equal(Reflect.get(pkgJson, 'sideEffects'), false);

    const srcRoot = path.join(pkgRoot, 'src');
    const badImports: string[] = [];
    for (const entry of fs.readdirSync(srcRoot, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.ts')) continue;
      const content = fs.readFileSync(path.join(srcRoot, entry.name), 'utf8');
      if (/(?:from|import)\s+['"]@(?:openwebclient|build-once-spa)\//.test(content)) {
        badImports.push(entry.name);
      }
    }
    assert.deepEqual(badImports, []);
  });
});

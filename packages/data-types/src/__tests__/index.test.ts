import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  ADMIN_INGEST_CAPABILITY,
  FEDERATED_SOCIAL_CAPABILITY,
  L0_CONTRACT_VERSION,
  LIVE_BROADCAST_CAPABILITY,
  RICH_MEDIA_CAPABILITY,
  VOD_LIBRARY_CAPABILITY,
  type BackendCapabilities,
  type ClientStateLike,
  type MediaItem,
  type OpenClientEnvConfig,
  type PlayerDriverPort,
} from '../index.ts';

function collectTsFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    if (entry === '__tests__') continue;
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      results.push(...collectTsFiles(fullPath));
    } else if (entry.endsWith('.ts')) {
      results.push(fullPath);
    }
  }
  return results;
}

describe('data-types/index barrel & Wave-0 dependency isolation', () => {
  it('re-exports L0 and L1 literal constants and root types cleanly', () => {
    assert.equal(L0_CONTRACT_VERSION, '1.0');
    assert.equal(VOD_LIBRARY_CAPABILITY, 'vodLibrary');
    assert.equal(LIVE_BROADCAST_CAPABILITY, 'liveBroadcast');
    assert.equal(FEDERATED_SOCIAL_CAPABILITY, 'federatedSocial');
    assert.equal(RICH_MEDIA_CAPABILITY, 'richMedia');
    assert.equal(ADMIN_INGEST_CAPABILITY, 'adminIngest');

    const typeCheckOnly: {
      media?: MediaItem;
      caps?: BackendCapabilities;
      env?: OpenClientEnvConfig;
      state?: ClientStateLike;
      driver?: PlayerDriverPort;
    } = {};
    assert.deepEqual(typeCheckOnly, {});
  });

  it('has zero @openwebclient/* dependencies in package.json and zero external @openwebclient/* imports in src/', () => {
    const pkgRoot = fileURLToPath(new URL('../../', import.meta.url));
    const pkgRaw: unknown = JSON.parse(readFileSync(join(pkgRoot, 'package.json'), 'utf8'));
    assert.ok(typeof pkgRaw === 'object' && pkgRaw !== null);

    assert.equal(Reflect.get(pkgRaw, 'name'), '@openwebclient/data-types');
    assert.equal(Reflect.get(pkgRaw, 'sideEffects'), false);
    assert.deepEqual(Reflect.get(pkgRaw, 'dependencies') ?? {}, {});

    const srcFiles = collectTsFiles(join(pkgRoot, 'src'));
    assert.ok(srcFiles.length >= 8);

    for (const filePath of srcFiles) {
      const content = readFileSync(filePath, 'utf8');
      assert.equal(
        content.includes('@openwebclient/'),
        false,
        `Unexpected @openwebclient/* import in Wave-0 file: ${filePath}`,
      );
      assert.equal(/\bany\b/.test(content), false, `Disallowed explicit any in ${filePath}`);
      assert.equal(/@ts-(ignore|expect-error|nocheck)/.test(content), false, `Disallowed @ts-* in ${filePath}`);
    }
  });
});

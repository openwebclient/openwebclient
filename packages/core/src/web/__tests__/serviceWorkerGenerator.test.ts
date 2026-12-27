import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generateServiceWorkerSource } from '#core/web/serviceWorkerGenerator';

describe('generateServiceWorkerSource', () => {
  it('should generate a deterministic Service Worker script embedding cacheVersion, precacheUrls, and offline fallback', () => {
    const swScript = generateServiceWorkerSource({
      cacheVersion: 'v2',
      precacheUrls: ['./app.js'],
      apiPathPrefixes: ['/api/'],
      offlineFallbackUrl: './offline.html',
    });

    assert.ok(swScript.includes('openclient-shell-v2'));
    assert.ok(swScript.includes('./app.js'));
    assert.ok(swScript.includes('/api/'));
    assert.ok(swScript.includes('./offline.html'));
  });
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createFairPlayController,
  extractFairPlayContentId,
  resolveHdcpResolutionCap,
} from '#playback-drm/fairPlayController';

describe('fairPlayController', () => {
  it('handles FairPlay SPC/CKC exchange, skd:// contentId parsing, and HDCP 2.2 -> 1.4 caps', async () => {
    assert.equal(extractFairPlayContentId('skd://asset-99'), 'asset-99');
    assert.equal(extractFairPlayContentId('  SKD://asset-99  '), 'asset-99');
    assert.equal(extractFairPlayContentId('skd://'), '');
    assert.equal(resolveHdcpResolutionCap('hdcp-2.2').maxHeight, 2160);
    assert.equal(resolveHdcpResolutionCap('hdcp-1.4').downgraded, true);
    assert.equal(resolveHdcpResolutionCap('hdcp-1.4').maxHeight, 1080);

    let certCalls = 0;
    let ckcCalls = 0;
    const seenIds: string[] = [];
    const fp = createFairPlayController({
      certificateUrl: 'https://drm.example/cert',
      licenseUrl: 'https://drm.example/ckc',
      fetchImpl: async (url, init) => {
        if (url.endsWith('/cert')) {
          certCalls += 1;
          return { ok: true, status: 200, arrayBuffer: async () => new Uint8Array([1, 2, certCalls]).buffer };
        }
        ckcCalls += 1;
        seenIds.push(init?.headers?.['X-FairPlay-Content-Id'] ?? '');
        if (ckcCalls === 1) return { ok: false, status: 401, arrayBuffer: async () => new ArrayBuffer(0) };
        return { ok: true, status: 200, arrayBuffer: async () => new Uint8Array([9, 8, 7]).buffer };
      },
    });

    const [c1, c2] = await Promise.all([fp.fetchAppCertificate(), fp.fetchAppCertificate()]);
    assert.equal(certCalls, 1);
    assert.equal(c1.length, 3);
    assert.equal(c2.length, 3);

    const ckc = await fp.exchangeSpcForCkc(new Uint8Array([9]), 'skd://asset-99');
    assert.equal(ckc.length, 3);
    assert.equal(certCalls, 2);
    assert.deepEqual(seenIds, ['asset-99', 'asset-99']);

    await assert.rejects(() => fp.exchangeSpcForCkc(new Uint8Array(0), 'asset-99'), /non-empty Uint8Array/);
    await assert.rejects(() => fp.exchangeSpcForCkc(new Uint8Array([1]), 'skd://'), /non-empty/);
  });
});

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
    assert.equal(resolveHdcpResolutionCap('hdcp-2.2').maxHeight, 2160);
    assert.equal(resolveHdcpResolutionCap('hdcp-1.4').downgraded, true);
    assert.equal(resolveHdcpResolutionCap('hdcp-1.4').maxHeight, 1080);

    const fp = createFairPlayController({
      certificateUrl: 'https://drm.example/cert',
      licenseUrl: 'https://drm.example/ckc',
      fetchImpl: async () => ({ ok: true, status: 200, arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer }),
    });
    const cert = await fp.fetchAppCertificate();
    const ckc = await fp.exchangeSpcForCkc(new Uint8Array([9]), 'asset-99');
    assert.equal(cert.length, 3);
    assert.equal(ckc.length, 3);
  });
});

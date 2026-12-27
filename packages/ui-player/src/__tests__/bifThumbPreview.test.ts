import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createBifThumbPreview } from '@openwebclient/ui-player/bifThumbPreview';

describe('bifThumbPreview', () => {
  it('creates, caches, and revokes JPEG ObjectURLs without leaking prior frames', () => {
    const created: string[] = [];
    const revoked: string[] = [];
    const origCreate = URL.createObjectURL;
    const origRevoke = URL.revokeObjectURL;
    let seq = 0;

    URL.createObjectURL = () => {
      const url = `blob:https://openclient.local/frame-${++seq}`;
      created.push(url);
      return url;
    };
    URL.revokeObjectURL = (url: string) => {
      revoked.push(url);
    };

    try {
      const preview = createBifThumbPreview();
      assert.equal(preview.getFrameUrl(null), null);

      const f1 = { index: 1, timestampMs: 10000, timestampSec: 10, offset: 0, length: 4, data: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]) };
      const u1 = preview.getFrameUrl(f1);
      assert.equal(u1, 'blob:https://openclient.local/frame-1');
      assert.equal(preview.getFrameUrl(f1), u1);

      const f2 = { index: 2, timestampMs: 20000, timestampSec: 20, offset: 4, length: 4, data: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]) };
      const u2 = preview.getFrameUrl(f2);
      assert.equal(u2, 'blob:https://openclient.local/frame-2');
      assert.deepEqual(revoked, [u1]);

      preview.revoke();
      assert.deepEqual(revoked, [u1, u2]);
      assert.equal(created.length, 2);
    } finally {
      URL.createObjectURL = origCreate;
      URL.revokeObjectURL = origRevoke;
    }
  });
});

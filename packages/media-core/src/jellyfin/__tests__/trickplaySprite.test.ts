import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveTrickplaySpritePosition } from '#src/jellyfin/trickplaySprite';

describe('resolveTrickplaySpritePosition', () => {
  it('computes Jellyfin 10.9+ tiled Trickplay sprite coordinates and URLs', () => {
    const frame = resolveTrickplaySpritePosition({
      serverUrl: 'http://localhost:8096',
      itemId: 'item-42',
      positionSec: 125,
      apiKey: 'k1',
      info: { width: 320, height: 180, tileWidth: 5, tileHeight: 5, thumbnailCount: 100, intervalMs: 10_000 },
    });
    assert.equal(frame?.frameIndex, 12);
    assert.equal(frame?.tileIndex, 0);
    assert.equal(frame?.offsetX, -(2 * 320));
    assert.equal(frame?.offsetY, -(2 * 180));
    assert.ok(frame?.tileUrl.includes('/Videos/item-42/Trickplay/320/0.jpg?api_key=k1'));

    const tile = resolveTrickplaySpritePosition({
      serverUrl: 'https://jf.local/',
      itemId: 'ep-1',
      positionSec: 65,
      apiKey: 'secret-key',
      info: {
        width: 320,
        height: 180,
        tileWidth: 5,
        tileHeight: 5,
        thumbnailCount: 100,
        intervalMs: 10000,
      },
    });
    assert.equal(tile?.offsetX, -320);
    assert.equal(tile?.offsetY, -180);
    assert.ok(tile?.tileUrl.includes('api_key=secret-key'));

    const invalid = resolveTrickplaySpritePosition({
      serverUrl: 'https://jf.local',
      itemId: 'ep-1',
      positionSec: -5,
      info: { width: 320, height: 180, tileWidth: 0, tileHeight: 0, thumbnailCount: 0, intervalMs: 0 },
    });
    assert.equal(invalid, null);
  });
});

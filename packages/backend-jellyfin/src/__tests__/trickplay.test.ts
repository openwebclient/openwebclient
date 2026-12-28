import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createJsonHttpClient } from '@openwebclient/backend-contract/httpClient';
import { fetchTrickplayInfo } from '#jellyfin/streaming/trickplay';
import {
  normalizeTrickplayMetadata,
  toL0TrickplayDescriptor,
} from '#jellyfin/streaming/trickplayNormalize';

describe('trickplay storyboard resolver', () => {
  it('should normalize Jellyfin Trickplay sprite-sheet metadata into cues and L0TrickplayDescriptor', () => {
    const info = normalizeTrickplayMetadata({
      origin: 'https://jf.example.invalid/',
      itemId: 'mov-1',
      mediaSourceId: 'ms-1',
      accessToken: 'tok-tp',
      trickplayMap: {
        'ms-1': {
          '320': { Width: 320, Height: 180, TileWidth: 2, TileHeight: 2, ThumbnailCount: 5, Interval: 5000 },
        },
      },
    });

    assert.equal(info.available, true);
    assert.equal(info.selectedWidth, 320);
    assert.equal(info.cues.length, 5);
    assert.deepEqual(info.cues[0], {
      index: 0,
      startSec: 0,
      endSec: 5,
      tileIndex: 0,
      tileUrl: 'https://jf.example.invalid/Videos/mov-1/Trickplay/320/0.jpg?mediaSourceId=ms-1&api_key=tok-tp',
      width: 320,
      height: 180,
      tileWidth: 2,
      tileHeight: 2,
      x: 0,
      y: 0,
      intervalMs: 5000,
    });
    assert.equal(info.cues[3]?.x, 320);
    assert.equal(info.cues[3]?.y, 180);
    assert.equal(info.cues[4]?.tileIndex, 1);
    assert.equal(info.cues[4]?.x, 0);

    const l0 = toL0TrickplayDescriptor(info);
    assert.equal(l0?.spriteUrls.length, 2);
    assert.equal(l0?.intervalMs, 5000);
  });

  it('should fetch Trickplay metadata from Jellyfin REST API and handle 404 gracefully', async () => {
    const request = createJsonHttpClient({
      origin: 'https://jf.example.invalid',
      maxRetries: 0,
      fetchImpl: async (url) => {
        if (url.includes('missing')) {
          return { ok: false, status: 404, headers: { get: () => null }, json: async () => ({}) };
        }
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({
            Trickplay: {
              'ms-2': {
                '160': { Width: 160, Height: 90, TileWidth: 5, TileHeight: 5, ThumbnailCount: 2, Interval: 10000 },
              },
            },
          }),
        };
      },
    });

    const found = await fetchTrickplayInfo(request, { origin: 'https://jf.example.invalid', itemId: 'ep-2', userId: 'u-1' });
    assert.equal(found.available, true);
    assert.equal(found.cues.length, 2);

    const missing = await fetchTrickplayInfo(request, { origin: 'https://jf.example.invalid', itemId: 'missing', userId: 'u-1' });
    assert.equal(missing.available, false);
    assert.deepEqual(missing.cues, []);
    assert.equal(toL0TrickplayDescriptor(missing), null);
  });
});

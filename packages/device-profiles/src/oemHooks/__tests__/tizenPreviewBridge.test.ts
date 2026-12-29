import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createTizenPreviewBridge } from '#device-profiles/oemHooks/tizenPreviewBridge';

describe('createTizenPreviewBridge', () => {
  it('publishes Samsung Smart Hub Preview rows via DI bridge and degrades gracefully off-Tizen', async () => {
    const noop = createTizenPreviewBridge({ previewApi: null });
    assert.equal(noop.available, false);
    const noopRes = await noop.publish([{ title: 'Continue Watching', tiles: [] }]);
    assert.equal(noopRes.ok, false);
    assert.equal(noopRes.reason, 'TIZEN_PREVIEW_API_UNAVAILABLE');

    let capturedJson = '';
    const tizen = createTizenPreviewBridge({
      previewApi: {
        setPreviewData(json, onSuccess) {
          capturedJson = json;
          onSuccess?.();
        },
      },
    });
    assert.equal(tizen.available, true);
    const res = await tizen.publish([
      {
        title: 'Continue Watching',
        tiles: [
          {
            id: 'ep-9',
            title: 'Episode 9',
            imageUrl: 'https://cdn.example.com/ep9.jpg',
            deepLinkPath: '/watch/ep-9?t=320',
          },
        ],
      },
    ]);
    assert.equal(res.ok, true);
    assert.equal(res.tileCount, 1);
    const parsed = JSON.parse(capturedJson);
    assert.equal(parsed.sections[0].tiles[0].image_ratio, '16by9');
    assert.equal(JSON.parse(parsed.sections[0].tiles[0].action_data).path, '/watch/ep-9?t=320');
  });
});

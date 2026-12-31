import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createSubtitleTrackDeliveryDescriptor,
  isSubtitleTrackDeliveryDescriptor,
} from '@openwebclient/backend-contract/l0';

describe('subtitleDelivery contract', () => {
  it('builds a frozen SubtitleTrackDeliveryDescriptor and validates via sound type guard', () => {
    const desc = createSubtitleTrackDeliveryDescriptor({
      id: 'sub-1',
      language: 'en',
      label: 'English',
      codec: 'subrip',
      format: 'srt',
      fallbackUrls: ['https://cdn.example/Stream.vtt', 'https://cdn.example/Stream.srt'],
      requiresServerBurnIn: false,
      default: true,
    });

    assert.equal(Object.isFrozen(desc), true);
    assert.equal(Object.isFrozen(desc.fallbackUrls), true);
    assert.equal(isSubtitleTrackDeliveryDescriptor(desc), true);
    assert.equal(isSubtitleTrackDeliveryDescriptor(null), false);
    assert.equal(isSubtitleTrackDeliveryDescriptor({ id: 'sub-1', fallbackUrls: [123] }), false);
  });
});

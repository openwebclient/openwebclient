import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { verifySubtitleTrackDeliveryDescriptors } from '@openwebclient/backend-conformance';

describe('verifySubtitleTrackDeliveryDescriptors', () => {
  it('accepts valid text and bitmap subtitle delivery descriptors', () => {
    const summary = verifySubtitleTrackDeliveryDescriptors([
      {
        id: 'sub-1',
        language: 'en',
        label: 'English',
        codec: 'subrip',
        format: 'srt',
        fallbackUrls: ['https://jf.local/Stream.vtt', 'https://jf.local/Stream.srt'],
        requiresServerBurnIn: false,
      },
      {
        id: 'sub-2',
        language: 'ja',
        label: 'Japanese PGS',
        codec: 'pgssub',
        format: 'vtt',
        fallbackUrls: [],
        requiresServerBurnIn: true,
      },
    ]);
    assert.equal(summary, 'Validated 2 subtitle delivery descriptor(s)');
  });

  it('rejects bitmap codecs without requiresServerBurnIn and text tracks with empty fallbackUrls', () => {
    assert.throws(
      () =>
        verifySubtitleTrackDeliveryDescriptors([
          {
            id: 'sub-pgs',
            language: 'en',
            label: 'PGS',
            codec: 'pgssub',
            format: 'vtt',
            fallbackUrls: [],
            requiresServerBurnIn: false,
          },
        ]),
      /requiresServerBurnIn=true/,
    );

    assert.throws(
      () =>
        verifySubtitleTrackDeliveryDescriptors([
          {
            id: 'sub-srt',
            language: 'en',
            label: 'SRT',
            codec: 'srt',
            format: 'srt',
            fallbackUrls: [],
            requiresServerBurnIn: false,
          },
        ]),
      /non-empty ordered fallbackUrls/,
    );
  });
});

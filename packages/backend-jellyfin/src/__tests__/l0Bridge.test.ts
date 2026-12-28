import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { HttpApiError } from '@openwebclient/backend-contract/httpErrors';
import { isContractError, isL0ResourceEnvelope, isPlaybackSourceDescriptor } from '@openwebclient/backend-contract/l0';
import {
  describeJellyfinL0Capabilities,
  toJellyfinContractError,
  toL0MediaEnvelope,
} from '#jellyfin/l0l1/l0Bridge';

describe('l0Bridge', () => {
  it('should describe Jellyfin L0 + L1 capabilities and normalize BaseItemDto to L0ResourceEnvelope', () => {
    const caps = describeJellyfinL0Capabilities();
    assert.equal(caps.providerId, 'jellyfin');
    assert.equal(caps.capabilities.quickConnect, true);
    assert.equal(caps.l1Capabilities.vodLibrary, true);
    assert.equal(caps.l1Capabilities.liveBroadcast, true);
    assert.equal(caps.l1Capabilities.richMedia, true);

    const envelope = toL0MediaEnvelope(
      'https://jf.example.invalid',
      {
        Id: 'ep-7',
        Name: 'The Pilot',
        Type: 'Episode',
        SeriesId: 'series-1',
        SeasonId: 'season-1',
        RunTimeTicks: 24_000_000_000,
        UserData: { PlaybackPositionTicks: 6_000_000_000, Played: false },
        MediaSources: [
          {
            Id: 'ms-7',
            Container: 'mp4',
            SupportsDirectPlay: true,
            MediaStreams: [
              { Type: 'Video', Codec: 'h264', Index: 0 },
              { Type: 'Audio', Codec: 'aac', IsDefault: true, Index: 1 },
            ],
          },
        ],
        Trickplay: {
          'ms-7': { '320': { Width: 320, Height: 180, TileWidth: 4, TileHeight: 4, ThumbnailCount: 2, Interval: 10000 } },
        },
      },
      { accessToken: 'tok-l0', correlationId: 'corr-7' },
    );

    assert.equal(isL0ResourceEnvelope(envelope), true);
    assert.equal(envelope.providerId, 'jellyfin');
    assert.equal(envelope.resourceType, 'episode');
    assert.equal(envelope.payload.seriesId, 'series-1');
    assert.equal(envelope.payload.playbackPositionTicks, 6_000_000_000);
    assert.equal(envelope.payload.sourceDescriptors.length, 1);
    assert.equal(isPlaybackSourceDescriptor(envelope.payload.sourceDescriptors[0]), true);
    assert.equal(envelope.payload.trickplay?.spriteUrls.length, 1);
    assert.equal(envelope.meta.correlationId, 'corr-7');
  });

  it('should map HttpApiError and generic failures to ContractError with status and retryable', () => {
    const httpErr = new HttpApiError('Upstream busy', {
      status: 503,
      code: 'JELLYFIN_HTTP_503',
      domain: 'JELLYFIN',
      retryable: true,
    });
    const mapped = toJellyfinContractError(httpErr, 'corr-503');
    assert.equal(isContractError(mapped), true);
    assert.equal(mapped.status, 503);
    assert.equal(mapped.retryable, true);
    assert.equal(mapped.providerId, 'jellyfin');
    assert.equal(mapped.correlationId, 'corr-503');

    const authErr = toJellyfinContractError(new HttpApiError('Denied', {
      status: 401,
      code: 'JELLYFIN_HTTP_401',
      domain: 'JELLYFIN',
      retryable: false,
    }));
    assert.equal(authErr.status, 401);
    assert.equal(authErr.retryable, false);
  });
});

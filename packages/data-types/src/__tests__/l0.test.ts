import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  L0_CONTRACT_VERSION,
  type ContractError,
  type L0Capabilities,
  type L0DrmScheme,
  type L0EnvelopeMeta,
  type L0ErrorCode,
  type L0PaginationMeta,
  type L0PlaybackProtocol,
  type L0ResourceEnvelope,
  type L0ResourceType,
  type L0SubtitleDescriptor,
  type L0TrickplayDescriptor,
  type PlaybackSourceDescriptor,
} from '../l0.ts';

describe('data-types/l0', () => {
  it('exports exact L0_CONTRACT_VERSION literal constant', () => {
    assert.equal(L0_CONTRACT_VERSION, '1.0');
  });

  it('models L0 envelopes, ContractError shape, and PlaybackSourceDescriptor', () => {
    const resourceType: L0ResourceType = 'media';
    const capabilities: L0Capabilities = { directPlayTranscode: true };
    const pagination: L0PaginationMeta = { limit: 20, offset: 0, totalCount: 1, hasMore: false };
    const meta: L0EnvelopeMeta = { requestId: 'req-1', pagination };

    const subtitle: L0SubtitleDescriptor = {
      id: 'sub-en',
      language: 'en',
      label: 'English',
      format: 'vtt',
      url: 'https://example.invalid/subs/en.vtt',
      default: true,
    };

    const trickplay: L0TrickplayDescriptor = {
      width: 160,
      height: 90,
      intervalMs: 10000,
      spriteUrls: ['https://example.invalid/sprites/0.jpg'],
    };

    const protocol: L0PlaybackProtocol = 'hls';
    const drmScheme: L0DrmScheme = 'widevine';

    const source: PlaybackSourceDescriptor = {
      url: 'https://example.invalid/master.m3u8',
      protocol,
      container: 'mpegts',
      videoCodec: 'h264',
      audioCodec: 'aac',
      bitrateBps: 6_000_000,
      drmScheme,
      subtitles: [subtitle],
      trickplay,
    };

    const envelope: L0ResourceEnvelope<PlaybackSourceDescriptor> = {
      contractVersion: L0_CONTRACT_VERSION,
      providerId: 'jellyfin',
      resourceType,
      id: 'item-1',
      title: 'Test Stream',
      capabilities,
      payload: source,
      meta,
    };

    const code: L0ErrorCode = 'NOT_FOUND';
    const error: ContractError = {
      name: 'ContractError',
      message: 'Item not found',
      code,
      status: 404,
      retryable: false,
      providerId: 'jellyfin',
      correlationId: 'corr-1',
      toJSON: () => ({
        code,
        status: 404,
        retryable: false,
        providerId: 'jellyfin',
        correlationId: 'corr-1',
        message: 'Item not found',
      }),
    };

    assert.equal(envelope.contractVersion, '1.0');
    assert.equal(envelope.payload.drmScheme, 'widevine');
    assert.equal(error.toJSON().status, 404);
  });
});

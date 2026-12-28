import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ADMIN_INGEST_CAPABILITY,
  FEDERATED_SOCIAL_CAPABILITY,
  LIVE_BROADCAST_CAPABILITY,
  RICH_MEDIA_CAPABILITY,
  VOD_LIBRARY_CAPABILITY,
  type AdminIngestStorageExtension,
  type FederatedSocialExtension,
  type L1CapabilityFlags,
  type L1CapabilityKey,
  type L1CapableAdapter,
  type L1ExtensionRegistry,
  type LiveBroadcastExtension,
  type RichMediaExtension,
  type VodLibraryExtension,
} from '../l1/index.ts';

describe('data-types/l1', () => {
  it('exports exact L1 capability literal constants', () => {
    assert.equal(VOD_LIBRARY_CAPABILITY, 'vodLibrary');
    assert.equal(LIVE_BROADCAST_CAPABILITY, 'liveBroadcast');
    assert.equal(FEDERATED_SOCIAL_CAPABILITY, 'federatedSocial');
    assert.equal(RICH_MEDIA_CAPABILITY, 'richMedia');
    assert.equal(ADMIN_INGEST_CAPABILITY, 'adminIngest');
  });

  it('models all L1 capability keys, extension registry, and adapter shape', async () => {
    const keys: ReadonlyArray<L1CapabilityKey> = [
      VOD_LIBRARY_CAPABILITY,
      LIVE_BROADCAST_CAPABILITY,
      FEDERATED_SOCIAL_CAPABILITY,
      RICH_MEDIA_CAPABILITY,
      ADMIN_INGEST_CAPABILITY,
    ];
    const flags: L1CapabilityFlags = {
      [VOD_LIBRARY_CAPABILITY]: true,
      [LIVE_BROADCAST_CAPABILITY]: true,
    };

    const vod: VodLibraryExtension = {
      getSeries: async () => null,
      getSeasons: async () => [],
      getEpisodes: async () => [],
      getTrickplay: async () => null,
      getMediaSegments: async () => [],
      getPlayState: async (itemId) => ({ itemId, positionSec: 0, played: false, isFavorite: false, playCount: 0 }),
      updatePlayState: async (itemId) => ({ itemId, positionSec: 10, played: false, isFavorite: false, playCount: 1 }),
    };

    const live: LiveBroadcastExtension = {
      listChannels: async () => [],
      getEpgPrograms: async () => [],
      listDvrTimers: async () => [],
      scheduleDvrTimer: async (input) => ({ id: 't-1', ...input, status: 'scheduled' }),
      cancelDvrTimer: async (timerId) => ({ cancelled: true, timerId }),
    };

    const federated: FederatedSocialExtension = {
      getInstanceMetadata: async () => ({
        domain: 'example.invalid', name: 'Node', software: 'peertube', version: '6.0',
        federationEnabled: true, supportsActivityPub: true,
      }),
      listChannels: async () => [],
      listComments: async () => [],
      postComment: async (targetId, body) => ({
        id: 'c-1', targetId, authorHandle: '@viewer@example.invalid', body, createdAt: '2026-01-01T00:00:00Z',
      }),
      followChannel: async (targetHandle) => ({ actorHandle: '@me@example.invalid', targetHandle, state: 'following' }),
      unfollowChannel: async (targetHandle) => ({ actorHandle: '@me@example.invalid', targetHandle, state: 'unfollowed' }),
    };

    const rich: RichMediaExtension = {
      listMusicAlbums: async () => [],
      listPlaylists: async () => [],
      getBook: async () => null,
      getComicArchive: async () => null,
      listPhotos: async () => [],
    };

    const admin: AdminIngestStorageExtension = {
      initMultipartUpload: async () => ({
        uploadId: 'u-1', objectKey: 'media/a.mp4', partSizeBytes: 5_242_880, totalParts: 1, expiresAt: '2026-01-01T01:00:00Z',
      }),
      signMultipartPart: async ({ uploadId, partNumber }) => ({
        uploadId, partNumber, signedUrl: 'https://example.invalid/upload', expiresAt: '2026-01-01T01:00:00Z',
      }),
      completeMultipartUpload: async ({ uploadId }) => ({
        uploadId, objectKey: 'media/a.mp4', assetId: 'asset-1', status: 'completed',
      }),
      abortMultipartUpload: async ({ uploadId }) => ({ uploadId, aborted: true }),
      listScheduledTasks: async () => [],
      triggerScheduledTask: async (id) => ({ id, name: 'Scan', state: 'running' }),
      triggerLibraryScan: async (libraryId = null) => ({ libraryId, scanId: 'scan-1', queued: true }),
    };

    const registry: L1ExtensionRegistry = {
      vodLibrary: vod,
      liveBroadcast: live,
      federatedSocial: federated,
      richMedia: rich,
      adminIngest: admin,
    };
    const adapter: L1CapableAdapter = { capabilities: flags, l1: registry };

    assert.equal(keys.length, 5);
    assert.equal((await adapter.l1?.vodLibrary?.updatePlayState('m-1', { positionSec: 10 }))?.positionSec, 10);
  });
});

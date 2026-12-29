import type { MediaBackendContract } from '@openwebclient/data-types/backend';
import { createInMemoryBackendAdapter, type CreateInMemoryBackendOptions } from '@openwebclient/backend-mock';
import type { L1ExtensionRegistry } from '@openwebclient/backend-contract/l1';

/** Options for creating a deterministic zero-network conformance test adapter. */
export interface CreateMockConformanceOptions extends CreateInMemoryBackendOptions {
  readonly enableL1Vod?: boolean;
}

/** Adapter instance returned by `createMockConformanceAdapter`, optionally carrying L1 extensions. */
export type MockConformanceAdapter = MediaBackendContract & {
  readonly l1?: L1ExtensionRegistry;
};

/**
 * Creates a deterministic, zero-network backend adapter wrapping `createInMemoryBackendAdapter`
 * for `runBackendContractConformance` in `'mock'` mode.
 */
export const createMockConformanceAdapter = (
  options: CreateMockConformanceOptions = {},
): MockConformanceAdapter => {
  const base = createInMemoryBackendAdapter(options);
  if (!options.enableL1Vod) {
    return base;
  }

  const vodLibrary: NonNullable<L1ExtensionRegistry['vodLibrary']> = {
    async getSeries(seriesId) {
      return { id: seriesId, title: 'Conformance Series', seasonCount: 1, episodeCount: 1 };
    },
    async getSeasons(seriesId) {
      return [{ id: `${seriesId}-s1`, seriesId, seasonNumber: 1, title: 'Season 1', episodeCount: 1 }];
    },
    async getEpisodes(seriesId, seasonId = `${seriesId}-s1`) {
      return [
        {
          id: `${seriesId}-ep1`,
          seriesId,
          seasonId,
          episodeNumber: 1,
          title: 'Pilot',
          durationSec: 1800,
        },
      ];
    },
    async getTrickplay(itemId) {
      return {
        itemId,
        intervalMs: 10000,
        width: 320,
        height: 180,
        columns: 5,
        rows: 5,
        spriteUrls: [`https://media.example.invalid/trickplay/${itemId}/0.jpg`],
      };
    },
    async getMediaSegments() {
      return [{ id: 'seg-intro', kind: 'intro', startSec: 0, endSec: 45 }];
    },
    async getPlayState(itemId) {
      return { itemId, positionSec: 0, played: false, isFavorite: false, playCount: 0 };
    },
    async updatePlayState(itemId, patch) {
      return {
        itemId,
        positionSec: patch.positionSec ?? 0,
        played: patch.played ?? false,
        isFavorite: patch.isFavorite ?? false,
        playCount: patch.playCount ?? 1,
      };
    },
  };

  return {
    ...base,
    capabilities: Object.freeze({ ...base.capabilities }),
    l1: Object.freeze({ vodLibrary }),
  };
};

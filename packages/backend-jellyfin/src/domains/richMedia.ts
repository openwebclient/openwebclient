import type { RawMediaItemInput } from '@openwebclient/backend-contract/contract';
import type { JsonHttpRequest, MediaItem } from '@openwebclient/data-types';
import type { JellyfinAdapterState } from '../authAndProfiles.ts';
import { enrichJellyfinItem } from '../itemEnricher.ts';

/** Normalized book/comic reading progress state mapped from Jellyfin `UserData`. */
export interface BookReadingProgress {
  readonly itemId: string;
  readonly currentPage: number;
  readonly totalPages: number;
  readonly progressPct: number;
  readonly completed: boolean;
}

/** Audio queue entry pairing a normalized `MediaItem` with its direct/universal audio stream URL. */
export interface AudioQueueTrack {
  readonly item: MediaItem;
  readonly streamUrl: string;
}

const readPositiveNumber = (obj: object, key: string): number => {
  const val = Reflect.get(obj, key);
  return typeof val === 'number' && Number.isFinite(val) && val > 0 ? val : 0;
};

/** Creates the Jellyfin `richMedia` slice for Music/Audio queues, Books/Comics, and Photos/Collections. */
export const createJellyfinRichMedia = ({
  request,
  state,
  origin,
}: {
  request: JsonHttpRequest;
  state: JellyfinAdapterState;
  origin: string;
}) => {
  const cleanOrigin = String(origin || '').replace(/\/+$/, '');
  const uid = () => encodeURIComponent(state.userId ?? '');
  const mapItem = (raw: RawMediaItemInput) => enrichJellyfinItem(cleanOrigin, raw);

  const buildAudioStreamUrl = (itemId: string, { container = 'opus,mp3|mp3,aac,flac' }: { container?: string } = {}): string => {
    const params = new URLSearchParams({
      UserId: state.userId ?? '',
      Container: container,
      TranscodingContainer: 'ts',
      TranscodingProtocol: 'hls',
      AudioCodec: 'aac',
    });
    if (state.accessToken) params.set('api_key', state.accessToken);
    return `${cleanOrigin}/Audio/${encodeURIComponent(itemId)}/universal?${params.toString()}`;
  };

  return {
    audio: {
      buildAudioStreamUrl,
      async listTracks(parentId?: string): Promise<AudioQueueTrack[]> {
        const data = await request<{ Items?: RawMediaItemInput[] }>('GET', `/Users/${uid()}/Items`, {
          query: { IncludeItemTypes: 'Audio', ...(parentId ? { ParentId: parentId } : {}), SortBy: 'ParentIndexNumber,IndexNumber,SortName', Recursive: true },
        });
        return (data.Items || []).map((raw) => {
          const item = mapItem(raw);
          return { item, streamUrl: buildAudioStreamUrl(item.id) };
        });
      },
      async getInstantMix(itemId: string, limit = 25): Promise<AudioQueueTrack[]> {
        const data = await request<{ Items?: RawMediaItemInput[] }>('GET', `/Items/${encodeURIComponent(itemId)}/InstantMix`, {
          query: { UserId: state.userId, Limit: limit },
        });
        return (data.Items || []).map((raw) => {
          const item = mapItem(raw);
          return { item, streamUrl: buildAudioStreamUrl(item.id) };
        });
      },
    },
    books: {
      async listBooks(libraryId?: string): Promise<MediaItem[]> {
        const data = await request<{ Items?: RawMediaItemInput[] }>('GET', `/Users/${uid()}/Items`, {
          query: { IncludeItemTypes: 'Book', ...(libraryId ? { ParentId: libraryId } : {}), Recursive: true },
        });
        return (data.Items || []).map(mapItem);
      },
      async getProgress(itemId: string): Promise<BookReadingProgress> {
        const raw = await request<RawMediaItemInput & { PageCount?: number }>('GET', `/Users/${uid()}/Items/${encodeURIComponent(itemId)}`);
        const totalPages = readPositiveNumber(raw, 'PageCount');
        const userData = Reflect.get(raw, 'UserData');
        const positionTicks = userData && typeof userData === 'object' ? readPositiveNumber(userData, 'PlaybackPositionTicks') : 0;
        const played = Boolean(userData && typeof userData === 'object' ? Reflect.get(userData, 'Played') : false);

        const currentPage = Math.max(0, Math.round(positionTicks / 10_000));
        const progressPct = totalPages > 0 ? Math.min(100, Math.round((currentPage / totalPages) * 100)) : (played ? 100 : 0);
        return { itemId, currentPage, totalPages, progressPct, completed: played || (totalPages > 0 && currentPage >= totalPages) };
      },
      async reportProgress({ itemId, page, totalPages }: { itemId: string; page: number; totalPages?: number }) {
        const safePage = Math.max(0, Math.round(page));
        const completed = typeof totalPages === 'number' && totalPages > 0 && safePage >= totalPages;

        await request('POST', '/Sessions/Playing/Progress', { body: { ItemId: itemId, PositionTicks: safePage * 10_000, IsPaused: true } });
        if (completed) await request('POST', `/Users/${uid()}/PlayedItems/${encodeURIComponent(itemId)}`);

        return {
          itemId,
          currentPage: safePage,
          totalPages: totalPages ?? 0,
          progressPct: totalPages && totalPages > 0 ? Math.min(100, Math.round((safePage / totalPages) * 100)) : 0,
          completed,
        };
      },
    },
    photos: {
      getPhotoUrl(itemId: string, { maxWidth = 1920, quality = 90 }: { maxWidth?: number; quality?: number } = {}) {
        const apiKeyParam = state.accessToken ? `&api_key=${encodeURIComponent(state.accessToken)}` : '';
        return `${cleanOrigin}/Items/${encodeURIComponent(itemId)}/Images/Primary?maxWidth=${maxWidth}&quality=${quality}${apiKeyParam}`;
      },
      async listPhotos(libraryId?: string): Promise<MediaItem[]> {
        const data = await request<{ Items?: RawMediaItemInput[] }>('GET', `/Users/${uid()}/Items`, {
          query: { IncludeItemTypes: 'Photo', ...(libraryId ? { ParentId: libraryId } : {}), Recursive: true },
        });
        return (data.Items || []).map(mapItem);
      },
    },
    collections: {
      async listCollections(libraryId?: string): Promise<MediaItem[]> {
        const data = await request<{ Items?: RawMediaItemInput[] }>('GET', `/Users/${uid()}/Items`, {
          query: { IncludeItemTypes: 'BoxSet', ...(libraryId ? { ParentId: libraryId } : {}), Recursive: true },
        });
        return (data.Items || []).map(mapItem);
      },
      async getItems(collectionId: string): Promise<MediaItem[]> {
        const data = await request<{ Items?: RawMediaItemInput[] }>('GET', `/Users/${uid()}/Items`, { query: { ParentId: collectionId, Recursive: false } });
        return (data.Items || []).map(mapItem);
      },
      async addItems(collectionId: string, itemIds: ReadonlyArray<string>) {
        await request('POST', `/Collections/${encodeURIComponent(collectionId)}/Items`, { query: { Ids: itemIds.join(',') } });
        return { collectionId, added: [...itemIds] };
      },
      async removeItems(collectionId: string, itemIds: ReadonlyArray<string>) {
        await request('DELETE', `/Collections/${encodeURIComponent(collectionId)}/Items`, { query: { Ids: itemIds.join(',') } });
        return { collectionId, removed: [...itemIds] };
      },
    },
  };
};

import { type RawMediaItemInput } from '@openwebclient/backend-contract/contract';
import type { JsonHttpRequest } from '@openwebclient/data-types/backend';
import type { JellyfinAdapterState } from './authAndProfiles.ts';
import { enrichJellyfinItem } from './itemEnricher.ts';

/** Creates the Jellyfin `userData` watchlist, history, played-state, and playlists slice. */
export const createJellyfinUserData = ({
  request,
  state,
  origin,
}: {
  request: JsonHttpRequest;
  state: JellyfinAdapterState;
  origin: string;
}) => {
  const uid = () => encodeURIComponent(state.userId ?? '');
  const mapItem = (raw: RawMediaItemInput) => enrichJellyfinItem(origin, raw);

  return {
    async getWatchlist() {
      const data = await request<{ Items?: RawMediaItemInput[] }>('GET', `/Users/${uid()}/Items`, {
        query: { Filters: 'IsFavorite', Recursive: true },
      });
      return (data.Items || []).map(mapItem);
    },
    async toggleWatchlist(itemId: string, add = true) {
      await request(
        add ? 'POST' : 'DELETE',
        `/Users/${uid()}/FavoriteItems/${encodeURIComponent(itemId)}`,
      );
      return { itemId, inWatchlist: add };
    },
    async getWatchHistory() {
      const data = await request<{ Items?: RawMediaItemInput[] }>('GET', `/Users/${uid()}/Items`, {
        query: {
          Filters: 'IsPlayed',
          SortBy: 'DatePlayed',
          SortOrder: 'Descending',
          Recursive: true,
        },
      });
      return (data.Items || []).map(mapItem);
    },
    async clearWatchHistory() {
      return {
        cleared: false,
        note: 'Jellyfin marks individual items unplayed via setPlayed(id, false).',
      };
    },
    async setPlayed(itemId: string, played: boolean) {
      await request(
        played ? 'POST' : 'DELETE',
        `/Users/${uid()}/PlayedItems/${encodeURIComponent(itemId)}`,
      );
      return { itemId, played: Boolean(played) };
    },
    async getPlaylists() {
      const data = await request<{ Items?: RawMediaItemInput[] }>('GET', `/Users/${uid()}/Items`, {
        query: { IncludeItemTypes: 'Playlist', Recursive: true },
      });
      return (data.Items || []).map(mapItem);
    },
    async createPlaylist({ name, itemIds = [] }: { name: string; itemIds?: string[] }) {
      return request('POST', '/Playlists', {
        body: { Name: name, Ids: itemIds, UserId: state.userId },
      });
    },
  };
};

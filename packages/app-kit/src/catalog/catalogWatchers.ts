import { createEnumGuard, freezeEnumValues } from '@openwebclient/data-types/account';
import type { Unsubscribe } from '@openwebclient/core/types';

/** Canonical store action types dispatched by `setCatalogWatchers`. */
export const CATALOG_WATCHER_ACTION = /*#__PURE__*/ Object.freeze({
  FETCH_EPISODE: 'CATALOG/FETCH_EPISODE',
  FETCH_VIDEOS: 'CATALOG/FETCH_VIDEOS',
} as const);

/** Union of canonical `CATALOG_WATCHER_ACTION` strings. */
export type CatalogWatcherAction = (typeof CATALOG_WATCHER_ACTION)[keyof typeof CATALOG_WATCHER_ACTION];

/** Ordered list of canonical `CatalogWatcherAction` strings. */
export const CATALOG_WATCHER_ACTIONS: readonly CatalogWatcherAction[] = freezeEnumValues(CATALOG_WATCHER_ACTION);

/** Runtime type guard verifying whether a value is a canonical `CatalogWatcherAction`. */
export const isCatalogWatcherAction = createEnumGuard(CATALOG_WATCHER_ACTIONS);

/** Store state slice watched to trigger episode metadata and stream manifest fetches. */
export interface CatalogWatcherStateLike {
  route?: { params?: { episodeId?: string } };
  selectedItemId?: string;
  catalog?: { currentEpisode?: { id?: string } | null };
  currentEpisode?: { id?: string } | null;
  userReady?: boolean;
}

/** Minimal reactive store contract required to install catalog watcher subscriptions. */
export interface CatalogWatcherContext {
  subscribe(listener: (state: CatalogWatcherStateLike) => void): Unsubscribe;
  dispatch(actionType: string, payload?: unknown): unknown;
  getState?(): CatalogWatcherStateLike;
}

export const episodeSlugRequiredStateValidate = (
  state?: CatalogWatcherStateLike | null,
): boolean => {
  return Boolean(state?.route?.params?.episodeId || state?.selectedItemId);
};

export const episodeVideosRequiredStateValidate = (
  state?: CatalogWatcherStateLike | null,
): boolean => {
  return Boolean(
    (state?.catalog?.currentEpisode?.id || state?.currentEpisode?.id) &&
      state?.userReady !== false,
  );
};

export const setCatalogWatchers = (context: CatalogWatcherContext) => {
  if (!context || typeof context.subscribe !== 'function' || typeof context.dispatch !== 'function') {
    throw new TypeError(
      'setCatalogWatchers: context must provide subscribe() and dispatch()',
    );
  }

  let lastEpisodeSlug: string | null = null;
  let lastEpisodeId: string | null = null;
  const unsubscribers: Unsubscribe[] = [];

  const watchThenGetCurrentEpisodeMetadata = (state: CatalogWatcherStateLike): void => {
    if (!episodeSlugRequiredStateValidate(state)) return;
    const slug = state?.route?.params?.episodeId ?? state?.selectedItemId ?? null;
    if (!slug || slug === lastEpisodeSlug) return;
    lastEpisodeSlug = slug;
    context.dispatch(CATALOG_WATCHER_ACTION.FETCH_EPISODE, {
      contentId: slug,
      episodeToGet: 'currentEpisode',
    });
  };

  const watchThenGetCurrentEpisodeVideos = (state: CatalogWatcherStateLike): void => {
    if (!episodeVideosRequiredStateValidate(state)) return;
    const episodeId = state?.catalog?.currentEpisode?.id ?? state?.currentEpisode?.id ?? null;
    if (!episodeId || episodeId === lastEpisodeId) return;
    lastEpisodeId = episodeId;
    context.dispatch(CATALOG_WATCHER_ACTION.FETCH_VIDEOS, {
      episodeId,
      episodeToGet: 'currentEpisode',
    });
  };

  return Object.freeze({
    name: 'video-player-catalog-watchers',

    install() {
      unsubscribers.push(context.subscribe(watchThenGetCurrentEpisodeMetadata));
      unsubscribers.push(context.subscribe(watchThenGetCurrentEpisodeVideos));
      if (typeof context.getState === 'function') {
        const current = context.getState();
        watchThenGetCurrentEpisodeMetadata(current);
        watchThenGetCurrentEpisodeVideos(current);
      }
    },

    destroy() {
      while (unsubscribers.length > 0) {
        const unsub = unsubscribers.pop();
        if (typeof unsub === 'function') unsub();
      }
    },
  });
};

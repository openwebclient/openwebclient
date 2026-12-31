import { APP_VIEW_ID, createTieredViewRegistry } from '@openwebclient/app-kit/routing';
import { renderHomeView } from '../routes/home/index.ts';
import type { WorkbenchViewRenderContext } from '../shared/index.ts';

/**
 * Compile-time-exhaustive tiered view registry for all 39 Workbench routes.
 * `home` stays statically imported for 1-hop `/` cold boot; all other 38 views use `import()` so each route splits into an on-demand chunk.
 */
export const workbenchViewRegistry = createTieredViewRegistry<WorkbenchViewRenderContext>({
  core: {
    [APP_VIEW_ID.HOME]: async () => renderHomeView,
    [APP_VIEW_ID.DETAILS]: async () => (await import('../routes/details/index.ts')).renderDetailsView,
    [APP_VIEW_ID.PLAYER]: async () => (await import('../routes/player/index.ts')).renderPlayerView,
    [APP_VIEW_ID.SETTINGS]: async () => (await import('../routes/settings/index.ts')).renderSettingsView,
    [APP_VIEW_ID.BROWSE]: async () => (await import('../routes/browse/index.ts')).renderBrowseView,
    [APP_VIEW_ID.LIBRARY]: async () => (await import('../routes/library/index.ts')).renderLibraryView,
    [APP_VIEW_ID.LIVE_TV]: async () => (await import('../routes/live-tv/index.ts')).renderLiveTvView,
    [APP_VIEW_ID.COMICS]: async () => (await import('../routes/comics/index.ts')).renderComicsView,
    [APP_VIEW_ID.READER]: async () => (await import('../routes/reader/index.ts')).renderReaderView,
    [APP_VIEW_ID.WATCHLIST]: async () => (await import('../routes/watchlist/index.ts')).renderWatchlistView,
    [APP_VIEW_ID.OPEN_MEDIA]: async () => (await import('../routes/open-media/index.ts')).renderOpenMediaView,
    [APP_VIEW_ID.SEARCH]: async () => (await import('../routes/search/index.ts')).renderSearchView,
    [APP_VIEW_ID.PROFILES]: async () => (await import('../routes/profiles/index.ts')).renderProfilesView,
  },
  loadExtended: async () => (await import('../routes/shared/extendedSharedRoutes.ts')).EXTENDED_VIEW_LOADERS,
});

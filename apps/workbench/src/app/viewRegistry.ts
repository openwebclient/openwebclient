import { createTieredViewRegistry } from '@openwebclient/app-kit/routing';
import { renderHomeView } from '../routes/home/index.ts';
import type { WorkbenchViewRenderContext } from '../shared/index.ts';

/**
 * Compile-time-exhaustive tiered view registry for all 39 Workbench routes.
 * `home` stays statically imported for 1-hop `/` cold boot; all other 38 views use `import()` so each route splits into an on-demand chunk.
 */
export const workbenchViewRegistry = createTieredViewRegistry<WorkbenchViewRenderContext>({
  core: {
    home: async () => renderHomeView,
    details: async () => (await import('../routes/details/index.ts')).renderDetailsView,
    player: async () => (await import('../routes/player/index.ts')).renderPlayerView,
    settings: async () => (await import('../routes/settings/index.ts')).renderSettingsView,
    browse: async () => (await import('../routes/browse/index.ts')).renderBrowseView,
    library: async () => (await import('../routes/library/index.ts')).renderLibraryView,
    'live-tv': async () => (await import('../routes/live-tv/index.ts')).renderLiveTvView,
    comics: async () => (await import('../routes/comics/index.ts')).renderComicsView,
    reader: async () => (await import('../routes/reader/index.ts')).renderReaderView,
    watchlist: async () => (await import('../routes/watchlist/index.ts')).renderWatchlistView,
    'open-media': async () => (await import('../routes/open-media/index.ts')).renderOpenMediaView,
    search: async () => (await import('../routes/search/index.ts')).renderSearchView,
    profiles: async () => (await import('../routes/profiles/index.ts')).renderProfilesView,
  },
  loadExtended: async () => (await import('../routes/shared/extendedSharedRoutes.ts')).EXTENDED_VIEW_LOADERS,
});

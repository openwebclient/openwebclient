import { createTieredViewRegistry } from '@openwebclient/app-kit/routing';
import { renderHomeView } from '../routes/home/index.ts';
import type { WorkbenchViewRenderContext } from '../shared/index.ts';

/** Compile-time-exhaustive tiered view registry for all 39 Workbench routes. */
export const workbenchViewRegistry = createTieredViewRegistry<WorkbenchViewRenderContext>({
  core: {
    home: async () => renderHomeView,
    details: async () => (await import('../routes/details/index.ts')).renderDetailsView,
    player: async () => (await import('../routes/player/index.ts')).renderPlayerView,
    settings: async () => (await import('../routes/settings/index.ts')).renderSettingsView,
    browse: async () => (await import('../routes/shared/index.ts')).renderBrowseView,
    library: async () => (await import('../routes/shared/index.ts')).renderLibraryView,
    'live-tv': async () => (await import('../routes/shared/index.ts')).renderLiveTvView,
    comics: async () => (await import('../routes/shared/index.ts')).renderComicsView,
    reader: async () => (await import('../routes/shared/index.ts')).renderReaderView,
    watchlist: async () => (await import('../routes/shared/index.ts')).renderWatchlistView,
    'open-media': async () => (await import('../routes/shared/index.ts')).renderOpenMediaView,
    search: async () => (await import('../routes/shared/index.ts')).renderSearchView,
    profiles: async () => (await import('../routes/shared/index.ts')).renderProfilesView,
  },
  loadExtended: async () => (await import('../routes/shared/index.ts')).EXTENDED_VIEW_LOADERS,
});

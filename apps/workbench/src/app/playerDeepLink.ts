import { resolvePlayableCatalogItem } from '@openwebclient/app-kit/catalog';
import type { PlaybackActionPlayOptions } from '@openwebclient/app-kit/player';
import { parsePlaybackStartTimeSec } from '@openwebclient/app-kit/routing/deep-link';
import type { ErrorScreenInfo } from '@openwebclient/ui-chrome';
import { classifyDeepLinkErrorCode, renderPlayerDeepLinkError } from '../features/player/index.ts';
import type { PlayItemSource, WorkbenchSampleItem } from '../shared/index.ts';
import { resolveWorkbenchRoute } from './routes.ts';

/** Dependencies for auto-starting playback on direct `/player/:id` navigation. */
export interface PlayerDeepLinkDeps {
  readonly path: string;
  readonly search?: string | undefined;
  readonly activeItems: ReadonlyArray<WorkbenchSampleItem>;
  readonly activePlayingItem: WorkbenchSampleItem | null;
  readonly streamLoaded: boolean;
  readonly errorHost?: HTMLElement | null;
  readonly onDeepLinkError?: ((info: ErrorScreenInfo) => void) | null;
  readonly playItem: (
    item: WorkbenchSampleItem,
    source?: PlayItemSource,
    options?: PlaybackActionPlayOptions,
  ) => Promise<void>;
}

/** Resolves a `/player/:id` (with optional `?t=<sec>`) route item and triggers playback when not already loaded. */
export const syncPlayerDeepLink = (deps: PlayerDeepLinkDeps): Promise<void> | null => {
  const { matched, params } = resolveWorkbenchRoute(deps.path);
  const routeId = params['id'];
  if (matched.view !== 'player' || !routeId) return null;

  const item = resolvePlayableCatalogItem(deps.activeItems, routeId);
  if (!item) {
    if (deps.errorHost) {
      const info = renderPlayerDeepLinkError({ host: deps.errorHost, path: deps.path, code: 'ERR-ROUTE-404' });
      deps.onDeepLinkError?.(info);
    }
    return null;
  }
  if (deps.streamLoaded && deps.activePlayingItem?.id === item.id) return null;

  const startTimeSec = parsePlaybackStartTimeSec(deps.path)
    ?? (deps.search ? parsePlaybackStartTimeSec(deps.search) : null);

  return deps.playItem(item, undefined, startTimeSec !== null ? { startTimeSec } : undefined).catch((err: unknown) => {
    if (deps.errorHost) {
      const code = classifyDeepLinkErrorCode(err);
      const info = renderPlayerDeepLinkError({ host: deps.errorHost, path: deps.path, code });
      deps.onDeepLinkError?.(info);
      return;
    }
    throw err;
  });
};

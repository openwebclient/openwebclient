import { resolvePlayableCatalogItem } from '@openwebclient/app-kit/catalog';
import { renderSharedPlayerView } from '@openwebclient/app-kit/views';
import { mergeWorkbenchPlayerState, syncWorkbenchPlayerParity } from '../../features/player/index.ts';
import { selectPlayerState } from '../../shared/index.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Completes the `player` guided-tour quest, mounts `<sbc-video-player>`, and syncs heading/state. */
export const renderPlayerView = (ctx: WorkbenchViewRenderContext): void => {
  ctx.guidedTour.completeStep('player');
  const routeId = ctx.params['id'];
  const routeItem = routeId ? resolvePlayableCatalogItem(ctx.activeItems, routeId) : null;
  const displayItem = routeItem ?? ctx.activePlayingItem;

  renderSharedPlayerView({
    ensureMounted: ctx.ensurePlayerMounted,
    headingEl: ctx.els.playerHeadingEl,
    subEl: ctx.els.playerSubEl,
    displayItem,
    syncPlayer: (mounted) => {
      if (mounted) {
        const merged = mergeWorkbenchPlayerState(
          selectPlayerState(ctx.player),
          mounted.playerState,
          ctx.streamLoaded,
        );
        const awaitingDeepLink = !ctx.streamLoaded && Boolean(routeItem || (!routeId && ctx.activePlayingItem));
        mounted.playerState = awaitingDeepLink ? { ...merged, status: 'buffering', loadingState: 'loading' } : merged;
      }
      syncWorkbenchPlayerParity(mounted, ctx.player, displayItem);
    },
  });
};

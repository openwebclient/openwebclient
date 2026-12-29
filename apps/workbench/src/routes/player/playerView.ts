import { resolvePlayableCatalogItem } from '@openwebclient/app-kit/catalog';
import { mergeWorkbenchPlayerState, syncWorkbenchPlayerParity } from '../../features/player/index.ts';
import { selectPlayerState } from '../../shared/index.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Completes the `player` guided-tour quest, mounts `<sbc-video-player>`, and syncs heading/state. */
export const renderPlayerView = (ctx: WorkbenchViewRenderContext): void => {
  ctx.guidedTour.completeStep('player');
  const routeId = ctx.params['id'];
  const routeItem = routeId ? resolvePlayableCatalogItem(ctx.activeItems, routeId) : null;

  const mounted = ctx.ensurePlayerMounted();
  if (mounted) {
    const merged = mergeWorkbenchPlayerState(
      selectPlayerState(ctx.player),
      mounted.playerState,
      ctx.streamLoaded,
    );
    const awaitingDeepLink = !ctx.streamLoaded && Boolean(routeItem || (!routeId && ctx.activePlayingItem));
    mounted.playerState = awaitingDeepLink ? { ...merged, status: 'buffering', loadingState: 'loading' } : merged;
  }

  const displayItem = routeItem ?? ctx.activePlayingItem;
  syncWorkbenchPlayerParity(mounted, ctx.player, displayItem);
  if (!displayItem) return;

  if (ctx.els.playerHeadingEl) ctx.els.playerHeadingEl.textContent = displayItem.title;
  if (ctx.els.playerSubEl) {
    ctx.els.playerSubEl.textContent =
      `${displayItem.kind} · ${displayItem.streamFormat.toUpperCase()} — ${displayItem.synopsis}`;
  }
};

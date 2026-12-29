import { mergeWorkbenchPlayerState, syncWorkbenchPlayerParity } from '../../features/player/index.ts';
import { selectPlayerState } from '../../shared/index.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Completes the `player` guided-tour quest, mounts `<sbc-video-player>`, and syncs heading/state. */
export const renderPlayerView = (ctx: WorkbenchViewRenderContext): void => {
  ctx.guidedTour.completeStep('player');
  const mounted = ctx.ensurePlayerMounted();
  if (mounted) {
    mounted.playerState = mergeWorkbenchPlayerState(
      selectPlayerState(ctx.player),
      mounted.playerState,
      ctx.streamLoaded,
    );
  }

  const routeId = ctx.params['id'];
  const displayItem =
    (routeId ? ctx.activeItems.find((i) => i.id === routeId) : undefined) ?? ctx.activePlayingItem;
  syncWorkbenchPlayerParity(mounted, ctx.player, displayItem);
  if (!displayItem) return;

  if (ctx.els.playerHeadingEl) ctx.els.playerHeadingEl.textContent = displayItem.title;
  if (ctx.els.playerSubEl) {
    ctx.els.playerSubEl.textContent =
      `${displayItem.kind} · ${displayItem.streamFormat.toUpperCase()} — ${displayItem.synopsis}`;
  }
};

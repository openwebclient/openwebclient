import { PLAYBACK_STATUS, isPlaybackStatus } from '@openwebclient/data-types/player';
import { resolvePlayableCatalogItem } from '@openwebclient/app-kit/catalog';
import { ensureSharedChildEl, renderSharedPlayerView } from '@openwebclient/app-kit/views';
import { mergeWorkbenchPlayerState, syncWorkbenchPlayerParity } from '../../features/player/index.ts';
import { selectPlayerState, type WorkbenchViewRenderContext } from '../../shared/index.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

const ensurePlayerScaffold = (host: HTMLElement | null) => {
  if (!host) return { headingEl: null, subEl: null };

  const header = ensureSharedChildEl(host, '.player-header', 'div', (el) => {
    el.className = 'sbc-panel-header player-header';
    el.innerHTML = [
      '<div class="sbc-panel-header-copy player-header-copy">',
      '<h1 id="player-heading" tabindex="-1">Adaptive Video Player</h1>',
      '<p id="player-sub">Every title loads its own verified DASH, HLS, or public-domain MP4 stream with live WebVTT captions and auto-cleanup on exit.</p>',
      '</div>',
      '<button id="btn-episodes-drawer" type="button" class="sbc-action-pill filter-pill" hidden>Episodes</button>',
    ].join('');
  });

  ensureSharedChildEl(host, '#player-slot', 'div', (el) => { el.id = 'player-slot'; });
  ensureSharedChildEl(host, '#episode-drawer', SBC_TAGS.EPISODE_DRAWER, (el) => { el.id = 'episode-drawer'; });
  return {
    headingEl: header.querySelector<HTMLElement>('#player-heading'),
    subEl: header.querySelector<HTMLElement>('#player-sub'),
  };
};

/** Completes the `player` guided-tour quest, mounts `<sbc-video-player>`, and syncs heading/state. */
export const renderPlayerView = (ctx: WorkbenchViewRenderContext): void => {
  ctx.guidedTour.completeStep('player');
  const { headingEl, subEl } = ensurePlayerScaffold(ctx.viewHost);
  const routeId = ctx.params['id'];
  const routeItem = routeId ? resolvePlayableCatalogItem(ctx.activeItems, routeId) : null;
  const displayItem = routeItem ?? ctx.activePlayingItem;

  renderSharedPlayerView({
    ensureMounted: ctx.ensurePlayerMounted,
    headingEl,
    subEl,
    displayItem,
    syncPlayer: (mounted) => {
      if (mounted) {
        const curStatus = mounted.playerState.status;
        const merged = mergeWorkbenchPlayerState(
          selectPlayerState(ctx.player),
          {
            ...mounted.playerState,
            status: isPlaybackStatus(curStatus) ? curStatus : PLAYBACK_STATUS.IDLE,
          },
          ctx.streamLoaded,
        );
        const awaitingDeepLink = !ctx.streamLoaded && Boolean(routeItem || (!routeId && ctx.activePlayingItem));
        mounted.playerState = awaitingDeepLink ? { ...merged, status: 'buffering', loadingState: 'loading' } : merged;
      }
      syncWorkbenchPlayerParity(mounted, ctx.player, displayItem);
    },
  });
};

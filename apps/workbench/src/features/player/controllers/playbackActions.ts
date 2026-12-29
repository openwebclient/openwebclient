import { ensureComponentsForView } from '#src/components/lazyRegistry.js';
import type { ClientRouter } from '@build-once-spa/client-router';
import type { ClientState, EventBus, ReactiveStore } from '@openwebclient/core';
import type { PlaybackEngine } from '@openwebclient/media-core';
import type { DeviceContext } from '@openwebclient/platform';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';
import type { PlayItemSource, WorkbenchActionFeedback, WorkbenchSampleItem } from '../../../shared/index.ts';
import type { WorkbenchActionElements } from '../types.ts';

/** Runtime dependencies required to start playback with pending + settled feedback. */
export interface PlaybackActionDeps {
  readonly router: ClientRouter;
  readonly store: ReactiveStore<ClientState>;
  readonly eventBus: EventBus;
  readonly feedback: WorkbenchActionFeedback;
  readonly els: WorkbenchActionElements;
  readonly getDeviceContext: () => DeviceContext;
  readonly getActiveItems: () => ReadonlyArray<WorkbenchSampleItem>;
  readonly setActivePlayingItem: (item: WorkbenchSampleItem | null) => void;
  readonly getPlayer: () => PlaybackEngine;
  readonly setStreamLoaded: (loaded: boolean) => void;
  readonly ensurePlayerMounted: () => SbcVideoPlayer | null;
  readonly renderState: () => void;
}

/** Applies pending component busy state for the control that initiated playback. */
export const applyPlayBusy = (
  els: WorkbenchActionElements,
  source: PlayItemSource,
  itemId: string,
  busy: boolean,
): void => {
  if (source === 'hero' && els.heroEl) els.heroEl.busyAction = busy ? 'play' : null;
  else if (source === 'details' && els.detailsEl) els.detailsEl.busyAction = busy ? 'play' : null;
  else if (source === 'details-episode' && els.detailsEl) els.detailsEl.busyEpisodeId = busy ? itemId : null;
  else if (source === 'live-tv' && els.liveTvGuideEl) els.liveTvGuideEl.busyChannelId = busy ? itemId : null;
};

/** Creates the workbench playback action with immediate busy state, guard, and settled toast/status. */
export const createPlayItem = (deps: PlaybackActionDeps): (
  item: WorkbenchSampleItem,
  source?: PlayItemSource,
) => Promise<void> => {
  const { feedback, els, store } = deps;
  const pushToast = (message: string): void => {
    store.dispatch('NOTIFICATION/PUSH', { message });
  };

  return async (item, source = 'details') => {
    const pending = item.isLive ? `Tuning ${item.title}…` : `Loading ${item.title}…`;
    if (!feedback.begin('play', pending)) return;

    applyPlayBusy(els, source, item.id, true);
    try {
      const activeItems = deps.getActiveItems();
      const fullItem = activeItems.find((entry) => entry.id === item.id) ?? item;
      const idx = activeItems.findIndex((entry) => entry.id === fullItem.id);
      deps.setActivePlayingItem(fullItem);

      deps.getPlayer().load(fullItem, {
        upNextItem: activeItems[(idx + 1) % activeItems.length] ?? null,
        playbackInfo: {
          itemId: fullItem.id, streamUrl: fullItem.streamUrl, format: fullItem.streamFormat, playMethod: 'DirectStream',
          audioTracks: fullItem.hasEmbeddedSubtitles ? ['en-US'] : ['Default'],
          subtitleTracks: fullItem.isLive ? ['off'] : fullItem.hasEmbeddedSubtitles ? ['off', 'en'] : ['off', 'en-US'],
          skipSegments: fullItem.skipSegments ?? [], trickplayCues: [], adBreaks: [],
        },
      });

      deps.router.navigate(`/player/${fullItem.id}`);
      deps.renderState();
      els.playerHeadingEl?.focus?.();

      if (typeof customElements !== 'undefined' && !customElements.get('sbc-video-player')) {
        await ensureComponentsForView('player');
      }
      const mounted = deps.ensurePlayerMounted();
      if (!mounted) {
        const message = `Could not open player for: ${fullItem.title}`;
        feedback.fail('play', message);
        pushToast(message);
        return;
      }

      deps.setStreamLoaded(true);
      const subtitlesText = fullItem.isLive || fullItem.hasEmbeddedSubtitles
        ? null
        : (await import('@openwebclient/backend-mock')).buildSampleWebVtt(fullItem.title, fullItem.streamFormat.toUpperCase(), fullItem.durationSec, fullItem.synopsis);
      const loaded = await mounted.loadMedia({
        streamUrl: fullItem.streamUrl, format: fullItem.streamFormat, deviceContext: deps.getDeviceContext(),
        eventBus: deps.eventBus, autoplay: true, posterUrl: fullItem.posterUrl ?? null,
        subtitlesText,
      });

      if (loaded) {
        const message = fullItem.isLive ? `Now tuned to: ${fullItem.title}` : `Now playing: ${fullItem.title}`;
        feedback.settle('play', message);
        pushToast(message);
      } else {
        const message = `Playback failed: ${fullItem.title}`;
        feedback.fail('play', message);
        pushToast(message);
      }
    } catch (err) {
      const message = `Playback failed: ${item.title}`;
      feedback.fail('play', message);
      pushToast(message);
    } finally {
      applyPlayBusy(els, source, item.id, false);
      deps.renderState();
    }
  };
};

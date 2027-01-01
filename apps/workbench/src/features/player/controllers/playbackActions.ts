import { STORE_ACTIONS } from '@openwebclient/core';
import { ensureComponentsForView } from '#src/components/lazyRegistry.js';
import type { ClientRouter } from '@build-once-spa/client-router';
import { createPlaybackActionController, type PlaybackActionPlayOptions } from '@openwebclient/app-kit/player';
import type { ClientState, EventBus, ReactiveStore } from '@openwebclient/core';
import type { PlaybackEngine } from '@openwebclient/media-core';
import type { DeviceContext } from '@openwebclient/platform';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';
import {
  formatMixedContentGuidance,
  type ActionFeedbackController,
  type PlayItemSource,
  type WorkbenchBackendSnapshot,
  type WorkbenchSampleItem,
} from '../../../shared/index.ts';
import type { WorkbenchActionElements } from '../types.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';
import { loadWorkbenchJassubConstructor, resolveJassubAssetUrl } from './jassubLoader.ts';

/** Runtime dependencies required to start playback with pending + settled feedback. */
export interface PlaybackActionDeps {
  readonly router: ClientRouter;
  readonly store: ReactiveStore<ClientState>;
  readonly eventBus: EventBus;
  readonly feedback: ActionFeedbackController;
  readonly els: WorkbenchActionElements;
  readonly getDeviceContext: () => DeviceContext;
  readonly getActiveItems: () => ReadonlyArray<WorkbenchSampleItem>;
  readonly getActiveBackend?: () => WorkbenchBackendSnapshot | null;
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
  options?: PlaybackActionPlayOptions,
) => Promise<void> =>
  createPlaybackActionController<WorkbenchSampleItem, PlayItemSource, DeviceContext, EventBus, unknown>({
    defaultSource: 'details',
    navigate: (path) => { deps.router.navigate(path); },
    notify: (message) => { deps.store.dispatch(STORE_ACTIONS.NOTIFICATION_PUSH, { message }); },
    feedback: deps.feedback,
    getDeviceContext: deps.getDeviceContext,
    eventBus: deps.eventBus,
    getActiveItems: deps.getActiveItems,
    setActivePlayingItem: deps.setActivePlayingItem,
    getPlayer: deps.getPlayer,
    setStreamLoaded: deps.setStreamLoaded,
    renderState: deps.renderState,
    preflightCheck: () => {
      const origin = deps.getActiveBackend?.()?.mixedContentOrigin;
      return origin ? formatMixedContentGuidance(origin) : null;
    },
    resolvePlaybackInfo: (fullItem) => deps.getActiveBackend?.()?.resolvePlaybackStream?.(fullItem) ?? null,
    resolveNextItem: (fullItem) => deps.getActiveBackend?.()?.resolveNextEpisode?.(fullItem) ?? null,
    setBusy: (source, itemId, busy) => { applyPlayBusy(deps.els, source, itemId, busy); },
    focusPlayerHeading: () => { deps.els.playerHeadingEl?.focus?.(); },
    ensurePlayerMounted: async () => {
      if (typeof customElements !== 'undefined' && !customElements.get(SBC_TAGS.VIDEO_PLAYER)) {
        await ensureComponentsForView('player');
      }
      return deps.ensurePlayerMounted();
    },
    buildSubtitlesText: async (fullItem) =>
      (await import('@openwebclient/backend-mock')).buildSampleWebVtt(
        fullItem.title,
        fullItem.streamFormat.toUpperCase(),
        fullItem.durationSec,
        fullItem.synopsis,
      ),
    jassubWorkerUrl: resolveJassubAssetUrl('worker.js'),
    jassubWasmUrl: resolveJassubAssetUrl('jassub-worker.wasm'),
    jassubLoader: loadWorkbenchJassubConstructor,
  });

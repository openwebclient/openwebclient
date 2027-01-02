import { createLazyPlaybackController } from '@openwebclient/app-kit/player';
import type { ClientState, EventBus, ReactiveStore } from '@openwebclient/core';
import type { PlaybackEngine, PlaybackState } from '@openwebclient/media-core';
import type { DeviceContext } from '@openwebclient/platform';
import type { SbcContentDetails, SbcHero } from '@openwebclient/ui-catalog';
import type { SbcGuidedTour, SbcPersonaLens } from '@openwebclient/ui-chrome';
import type { SbcLiveTvGuide } from '@openwebclient/ui-player-chrome';
import type { SbcLayoutInspector } from '@openwebclient/ui-chrome';
import type { GuidedTourController } from '../shared/index.ts';

const IDLE_STATE: PlaybackState = Object.freeze({
  item: null, status: 'idle', positionSec: 0, durationSec: 0, bufferedSec: 0, playbackRate: 1, volume: 1, muted: false,
  streamUrl: null, audioTrack: 'default', audioTracks: [], activeStreams: 0, subtitleTrack: 'off', subtitleTracks: ['off'],
  subtitleStyle: { fontSizePx: 18, color: '#ffffff', backgroundColor: 'rgba(0,0,0,0.7)', delaySec: 0 },
  qualityCeiling: 'auto', playMethod: 'DirectStream', activeSkipSegment: null, activeAdBreak: null, upNextItem: null,
  upNextCountdownSec: 0, skipModes: { intro: 'prompt', recap: 'prompt', outro: 'prompt' }, contentRating: null,
  autoplayNext: true, isLive: false, subtitlesDelayedSec: 0,
  hardwareConfig: { maxBitrateKbps: 12000, bufferGoalSec: 20, gapJumpToleranceSec: 0.8, lowMemoryMode: false, preferredDrm: null },
  diagnostics: { engine: 'idle', droppedFrames: 0, rebufferCount: 0, bitrateKbps: 0 },
});

/** Creates the lazy playback controller that defers `media-core` and Shaka/HTML drivers until playback routes. */
export const createWorkbenchLazyPlayback = (deps: {
  readonly getDeviceContext: () => DeviceContext;
  readonly eventBus: EventBus;
  readonly store: ReactiveStore<ClientState>;
  readonly onReady: () => void;
}) =>
  createLazyPlaybackController<PlaybackEngine, PlaybackState>({
    idleState: IDLE_STATE,
    createEngine: async () => {
      const [{ createPlaybackEngine, registerDefaultVideoDriver }, { createVideoElementDriver }, { createShakaStreamEngine }] = await Promise.all([
        import('@openwebclient/media-core'),
        import('@openwebclient/playback-driver-html'),
        import('@openwebclient/playback-driver-shaka'),
      ]);
      const shakaEngine = createShakaStreamEngine();
      registerDefaultVideoDriver((opts) => createVideoElementDriver({ ...opts, engines: [shakaEngine] }));
      return createPlaybackEngine({ deviceContext: deps.getDeviceContext(), eventBus: deps.eventBus, store: deps.store });
    },
    onReady: deps.onReady,
  });

/** Lazily hydrates `workbenchRuntimeConfig` off the eager-boot critical path. */
export const createLazyRuntimeConfigBridge = (deps: {
  readonly store: ReactiveStore<ClientState>;
  readonly eventBus: EventBus;
  readonly deviceTargetId: string;
}) => {
  let bridge: { notifyDeviceTarget: (id: string) => void; notifyLocation: (href: string) => void; dispose: () => void } | null = null;
  void import('./workbenchRuntimeConfig.ts').then(({ initWorkbenchRuntimeConfig }) => {
    bridge = initWorkbenchRuntimeConfig({
      store: deps.store,
      eventBus: deps.eventBus,
      href: window.location.href,
      deviceTargetId: deps.deviceTargetId,
      eventTarget: window,
    });
  });

  return {
    notifyDeviceTarget: (id: string) => bridge?.notifyDeviceTarget(id),
    notifyLocation: (href: string) => bridge?.notifyLocation(href),
    dispose: () => bridge?.dispose(),
  };
};

/** Dynamic getter-backed element facade querying `#openclient-view-host` on demand. */
export const createDynamicActionElements = (viewHostEl: HTMLElement | null) => ({
  get heroEl() { return viewHostEl?.querySelector<SbcHero>(SBC_TAGS.HERO) ?? null; },
  get detailsEl() { return viewHostEl?.querySelector<SbcContentDetails>('#content-details, sbc-content-details') ?? null; },
  get libraryDetailsEl() { return viewHostEl?.querySelector<SbcContentDetails>('#library-details') ?? null; },
  get liveTvGuideEl() { return viewHostEl?.querySelector<SbcLiveTvGuide>(SBC_TAGS.LIVE_TV_GUIDE) ?? null; },
  get playerHeadingEl() { return viewHostEl?.querySelector<HTMLElement>('#player-heading') ?? null; },
});

/** Loads glossary tooltips lazily off the critical boot path. */
export const loadWorkbenchGlossary = (): void => {
  void Promise.all([import('@openwebclient/ui-chrome/glossary'), import('@openwebclient/app-kit/views/glossary')]).then(
    ([{ bindGlossaryTooltips, registerGlossaryDictionary }, { OPENCLIENT_GLOSSARY }]) => {
      registerGlossaryDictionary(OPENCLIENT_GLOSSARY);
      bindGlossaryTooltips(document.getElementById('main-content'), OPENCLIENT_GLOSSARY);
    },
  );
};

import type { LazyDevToolsDeps } from './bridges/lazyDevToolsBridge.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

/** Lazily hydrates `lazyDevToolsBridge` off the eager-boot critical path. */
export const createLazyDevToolsProxy = (deps: LazyDevToolsDeps) => {
  let real: { sync(): void; toggle(): void; close(): void; isOpen(): boolean } | null = null;
  const load = () => import('./bridges/lazyDevToolsBridge.ts').then(({ createLazyDevToolsBridge }) => {
    if (!real) real = createLazyDevToolsBridge(deps);
    return real;
  });

  void load();
  return {
    sync: () => {
      if (real) { real.sync(); return; }
      if (deps.overlayEl?.open) void load().then((d) => d.sync());
    },
    toggle: () => {
      if (real) { real.toggle(); return; }
      if (deps.overlayEl) {
        deps.overlayEl.open = !deps.overlayEl.open;
        void load().then((d) => d.sync());
        return;
      }
      void load().then((d) => d.toggle());
    },
    close: () => {
      if (real) { real.close(); return; }
      if (deps.overlayEl) deps.overlayEl.open = false;
    },
    isOpen: () => real?.isOpen() ?? Boolean(deps.overlayEl?.open),
  };
};

/** Lazily hydrates guided tour and role perspective switcher off the eager-boot path. */
export const createLazyTourAndRole = (opts: {
  readonly guidedTourEl: SbcGuidedTour | null;
  readonly rolePanelEl: SbcPersonaLens | null;
  readonly layoutInspectorEl: SbcLayoutInspector | null;
  readonly onPlayFirstItem: () => void;
}): GuidedTourController => {
  let real: GuidedTourController | null = null;
  void import('./workbenchTourAndRole.ts').then(({ initWorkbenchTourAndRole }) => {
    real = initWorkbenchTourAndRole(opts);
  });
  return {
    completeStep: (id) => real?.completeStep(id) ?? false,
    dismiss: () => real?.dismiss(),
    reopen: () => real?.reopen(),
    getState: () => real?.getState() ?? { completedSteps: [], completedCount: 0, totalCount: 3, dismissed: false, allDone: false },
  };
};

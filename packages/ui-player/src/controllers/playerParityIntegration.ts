import { PLAYBACK_STATUS, PLAYER_COMMAND } from '@openwebclient/data-types/player';
import { emitComponentEvent } from '@openwebclient/ui-kit/dom-utils';
import type { VideoPlayerHostLike } from '../constants.ts';
import { PLAYER_DOM_EVENT } from '../playerProtocol.ts';
import {
  getPlayerPreferences,
  subscribePlayerPreferences,
  updatePlayerPreferences,
} from '../sync/playerPreferences.ts';
import {
  bindNextEpisodeView,
  createNextEpisodeController,
  updateNextEpisodeView,
  type NextEpisodeController,
  type NextEpisodeItem,
} from '@openwebclient/ui-player-chrome/next-episode';
import { DEFAULT_PLAYER_SHORTCUTS, ShortcutOverlayController } from '@openwebclient/ui-player-chrome/shortcuts';
import { TheaterController } from '@openwebclient/ui-player-chrome/theater';
import type { PlayerElements } from '../template.ts';
import { bindControlEvents } from './bindControlEvents.ts';
import { bindVideoEvents } from './bindVideoEvents.ts';
import { executePlayerButtonCommand } from './controlCommands.ts';
import { togglePlayerFullscreen } from './playerHudController.ts';

/** Coordinated `#119` + `#121` runtime controllers attached to `<sbc-video-player>`. */
export interface PlayerParityControllers {
  readonly theater: TheaterController;
  readonly shortcutOverlay: ShortcutOverlayController;
  readonly nextEpisode: NextEpisodeController;
  setNextEpisodeItem(item: NextEpisodeItem | null): void;
  syncPlayback(): void;
  destroy(): void;
}

/** Attaches `TheaterController`, `ShortcutOverlayController`, and `NextEpisodeController` to `SbcVideoPlayer`. */
export const createPlayerParityIntegration = (
  host: VideoPlayerHostLike,
  els: PlayerElements,
  onExitFullscreen: () => void,
): PlayerParityControllers => {
  const theater = new TheaterController({
    host,
    stage: els.stage,
    button: els.btnTheater,
    onExitFullscreen,
  });

  const shortcutOverlay = new ShortcutOverlayController({
    container: els.shortcutOverlay,
    escapeTarget: els.stage,
    bindings: DEFAULT_PLAYER_SHORTCUTS,
  });

  const onShortcutsClick = (): void => {
    shortcutOverlay.toggle();
  };
  els.btnShortcuts?.addEventListener('click', onShortcutsClick);

  const nextEpisode = createNextEpisodeController({
    eventTarget: host,
    getAutoplayNext: () => getPlayerPreferences().autoplayNext,
    subscribeAutoplayNext: (listener) => subscribePlayerPreferences((prefs) => listener(prefs.autoplayNext)),
    setAutoplayNext: (enabled) => updatePlayerPreferences({ autoplayNext: enabled }).autoplayNext,
    onStateChange: (nextState) => {
      updateNextEpisodeView(els.nextEpisodeSlot, nextState);
      if (nextState.visible) els.upNextBanner.style.display = 'none';
    },
    onPlayNext: () => {
      executePlayerButtonCommand(host, els, PLAYER_COMMAND.PLAY_NEXT);
    },
    onReplay: () => {
      els.video.currentTime = 0;
      void els.video.play?.().catch(() => false);
      emitComponentEvent(host, PLAYER_DOM_EVENT.ACTION, { command: PLAYER_COMMAND.REPLAY });
    },
  });

  const unbindNextView = bindNextEpisodeView(els.nextEpisodeSlot, {
    onPlayNext: () => nextEpisode.playNext(),
    onCancel: () => nextEpisode.cancel(),
    onReplay: () => nextEpisode.replay(),
  });

  updateNextEpisodeView(els.nextEpisodeSlot, nextEpisode.getState());

  return Object.freeze({
    theater,
    shortcutOverlay,
    nextEpisode,
    setNextEpisodeItem: (item: NextEpisodeItem | null) => nextEpisode.resetForItem(item),
    syncPlayback: () => {
      const s = host._state;
      nextEpisode.updatePlayback({
        positionSec: s.positionSec,
        durationSec: s.durationSec,
        isLive: s.isLive,
        inAdBreak: Boolean(s.activeAdBreak),
        ended: s.status === PLAYBACK_STATUS.ENDED,
      });
    },
    destroy: () => {
      els.btnShortcuts?.removeEventListener('click', onShortcutsClick);
      unbindNextView();
      nextEpisode.destroy();
      shortcutOverlay.destroy();
      theater.destroy();
    },
  });
};

/** Attaches video, HUD control, and parity controllers onto a freshly rendered ShadowRoot. */
export const mountPlayerControllers = (
  host: VideoPlayerHostLike & {
    _unbindVideo: (() => void) | null;
    _unbindControls: (() => void) | null;
    _parity: PlayerParityControllers | null;
    _pendingNextEpisode: NextEpisodeItem | null;
  },
  els: PlayerElements,
): void => {
  host._unbindVideo = bindVideoEvents({ host, video: els.video });
  host._unbindControls = bindControlEvents({ host, els });
  host._parity = createPlayerParityIntegration(host, els, () => {
    if (els.stage.getAttribute?.('data-fullscreen') === 'true') togglePlayerFullscreen(els);
  });

  if (host._pendingNextEpisode) host._parity.setNextEpisodeItem(host._pendingNextEpisode);
};

/** Tears down mounted video, HUD control, and parity controllers cleanly on disconnect. */
export const teardownPlayerControllers = (host: {
  _unbindVideo: (() => void) | null;
  _unbindControls: (() => void) | null;
  _parity: PlayerParityControllers | null;
  _els: PlayerElements | null;
  _mounted: boolean;
}): void => {
  host._unbindVideo?.();
  host._unbindVideo = null;

  host._unbindControls?.();
  host._unbindControls = null;

  host._parity?.destroy();
  host._parity = null;
  host._els = null;
  host._mounted = false;
};

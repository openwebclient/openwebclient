import { PLAYBACK_STATUS, PLAYER_COMMAND } from '@openwebclient/data-types/player';
import { emitComponentEvent, isKeyboardEventLike } from '@openwebclient/ui-kit/dom-utils';
import type { VideoPlayerHostLike } from '../constants.ts';
import { PLAYER_DATA_ATTR, PLAYER_DOM_EVENT, PLAYER_KEY } from '../playerProtocol.ts';
import { closeSettingsMenu, isSettingsMenuOpen } from '../sync/overlays/settingsMenuState.ts';
import type { PlayerElements } from '../template.ts';
import { executePlayerButtonCommand } from './controlCommands.ts';

const HUD_IDLE_HIDE_MS = 3000;
const TOAST_MS = 1100;

const invokeVoidMethod = (target: unknown, method: string): boolean => {
  if (!target || typeof target !== 'object') return false;
  const fn: unknown = Reflect.get(target, method);
  if (typeof fn !== 'function') return false;
  const res: unknown = Reflect.apply(fn, target, []);
  if (res && typeof res === 'object' && 'catch' in res && typeof Reflect.get(res, 'catch') === 'function') {
    const catchFn: unknown = Reflect.get(res, 'catch');
    if (typeof catchFn === 'function') Reflect.apply(catchFn, res, [() => false]);
  }
  return true;
};

interface WebkitFullscreenDocument { webkitFullscreenElement?: Element | null; }
const hasWebkitFullscreen = (doc: Document): doc is Document & WebkitFullscreenDocument => 'webkitFullscreenElement' in doc;

const getActiveFullscreenElement = (): Element | null => {
  if (typeof document === 'undefined') return null;
  return document.fullscreenElement ?? (hasWebkitFullscreen(document) ? document.webkitFullscreenElement ?? null : null);
};

/** Syncs `data-fullscreen` and accessible labels on stage and fullscreen button. */
export const syncFullscreenAttributes = (els: PlayerElements, isFs: boolean): void => {
  els.stage.setAttribute?.(PLAYER_DATA_ATTR.FULLSCREEN, isFs ? 'true' : 'false');
  els.btnFs.setAttribute?.(PLAYER_DATA_ATTR.FULLSCREEN, isFs ? 'true' : 'false');
  els.btnFs.setAttribute?.('aria-label', isFs ? 'Exit Fullscreen (F)' : 'Enter Fullscreen (F)');
};

/** Toggles fullscreen on the player stage with Safari/WebKit fallbacks. */
export const togglePlayerFullscreen = (els: PlayerElements): boolean => {
  const activeFs = getActiveFullscreenElement();
  if (activeFs && typeof document !== 'undefined') {
    if (!invokeVoidMethod(document, 'exitFullscreen')) invokeVoidMethod(document, 'webkitExitFullscreen');
    syncFullscreenAttributes(els, false);
    return false;
  }

  if (!invokeVoidMethod(els.stage, 'requestFullscreen')) {
    if (!invokeVoidMethod(els.stage, 'webkitRequestFullscreen')) {
      invokeVoidMethod(els.video, 'webkitEnterFullscreen');
    }
  }

  syncFullscreenAttributes(els, true);
  return true;
};

/** Creates an auto-hiding HUD timer and transient center feedback toast controller. */
export const createPlayerHudController = (host: VideoPlayerHostLike, els: PlayerElements) => {
  let hudTimer: ReturnType<typeof setTimeout> | null = null;
  let toastTimer: ReturnType<typeof setTimeout> | null = null;

  const showToast = (label: string): void => {
    if (!els.actionToast) return;
    els.actionToast.textContent = label;
    els.actionToast.style.display = 'block';

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (els.actionToast) els.actionToast.style.display = 'none';
    }, TOAST_MS);
  };

  const wakeHud = (): void => {
    els.stage.setAttribute?.(PLAYER_DATA_ATTR.HUD_HIDDEN, 'false');
    if (hudTimer) clearTimeout(hudTimer);
    if (
      host._state.status !== PLAYBACK_STATUS.PLAYING
      || els.stage.getAttribute?.(PLAYER_DATA_ATTR.URL_OPEN) === 'true'
      || els.stage.getAttribute?.(PLAYER_DATA_ATTR.SETTINGS_OPEN) === 'true'
    ) return;

    hudTimer = setTimeout(() => {
      if (
        host._state.status === PLAYBACK_STATUS.PLAYING
        && els.stage.getAttribute?.(PLAYER_DATA_ATTR.URL_OPEN) !== 'true'
        && els.stage.getAttribute?.(PLAYER_DATA_ATTR.SETTINGS_OPEN) !== 'true'
      ) {
        els.stage.setAttribute?.(PLAYER_DATA_ATTR.HUD_HIDDEN, 'true');
      }
    }, HUD_IDLE_HIDE_MS);
  };

  const onFsChange = (): void => { syncFullscreenAttributes(els, Boolean(getActiveFullscreenElement())); };
  const destroy = (): void => { if (hudTimer) clearTimeout(hudTimer); if (toastTimer) clearTimeout(toastTimer); };
  return Object.freeze({ showToast, wakeHud, onFsChange, destroy });
};

/** Wires URL bar, diagnostics QoS, settings popover, and center pause-overlay clicks. */
export const bindPlayerOverlayActions = (host: VideoPlayerHostLike, els: PlayerElements): void => {
  els.btnToggleUrl?.addEventListener('click', () => {
    const nextOpen = els.stage.getAttribute?.(PLAYER_DATA_ATTR.URL_OPEN) !== 'true';
    els.stage.setAttribute?.(PLAYER_DATA_ATTR.URL_OPEN, nextOpen ? 'true' : 'false');
    if (nextOpen) els.networkUrlInput?.focus?.();
  });

  els.btnToggleQos?.addEventListener('click', () => {
    host._showQos = !host._showQos;
    els.stage.setAttribute?.(PLAYER_DATA_ATTR.QOS_OPEN, host._showQos ? 'true' : 'false');
    host.updateQos();
  });

  els.networkUrlForm?.addEventListener('submit', (e: Event) => {
    e.preventDefault();
    const url = els.networkUrlInput?.value?.trim() ?? '';
    if (!url) return;
    els.stage.setAttribute?.(PLAYER_DATA_ATTR.URL_OPEN, 'false');
    emitComponentEvent(host, PLAYER_DOM_EVENT.OPEN_URL, { url });
    void host.loadMedia?.({ streamUrl: url, autoplay: true, streamGatewayUrl: host._streamGatewayUrl ?? null });
  });

  els.btnSettings?.addEventListener('click', () => {
    const nextOpen = !isSettingsMenuOpen(els);
    if (els.settingsMenu) els.settingsMenu.hidden = !nextOpen;
    els.btnSettings?.setAttribute?.('aria-expanded', nextOpen ? 'true' : 'false');
    els.stage.setAttribute?.(PLAYER_DATA_ATTR.SETTINGS_OPEN, nextOpen ? 'true' : 'false');
  });

  els.pauseOverlay?.addEventListener('click', () => {
    closeSettingsMenu(els);
    host._autoplayBlocked = false;
    host._state = { ...host._state, autoplayBlocked: false };
    executePlayerButtonCommand(host, els, PLAYER_COMMAND.TOGGLE_PLAY);
  });

  els.stage.addEventListener('keydown', (e: Event) => {
    if (!isKeyboardEventLike(e) || e.key !== PLAYER_KEY.ESCAPE) return;
    if (!closeSettingsMenu(els)) return;
    e.preventDefault?.();
    e.stopPropagation?.();
    els.btnSettings?.focus?.();
  });
};

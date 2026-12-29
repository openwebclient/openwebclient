import type { VideoPlayerHostLike } from '../constants.ts';
import type { PlayerElements } from '../template.ts';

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

const getActiveFullscreenElement = (): unknown => {
  if (typeof document === 'undefined') return null;
  return document.fullscreenElement ?? Reflect.get(document, 'webkitFullscreenElement') ?? null;
};

/** Syncs `data-fullscreen` and accessible labels on stage and fullscreen button. */
export const syncFullscreenAttributes = (els: PlayerElements, isFs: boolean): void => {
  els.stage.setAttribute?.('data-fullscreen', isFs ? 'true' : 'false');
  els.btnFs.setAttribute?.('data-fullscreen', isFs ? 'true' : 'false');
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
    els.stage.setAttribute?.('data-hud-hidden', 'false');
    if (hudTimer) clearTimeout(hudTimer);
    if (host._state.status !== 'playing' || els.stage.getAttribute?.('data-url-open') === 'true') return;

    hudTimer = setTimeout(() => {
      if (host._state.status === 'playing' && els.stage.getAttribute?.('data-url-open') !== 'true') {
        els.stage.setAttribute?.('data-hud-hidden', 'true');
      }
    }, HUD_IDLE_HIDE_MS);
  };

  const onFsChange = (): void => {
    syncFullscreenAttributes(els, Boolean(getActiveFullscreenElement()));
  };

  const destroy = (): void => {
    if (hudTimer) clearTimeout(hudTimer);
    if (toastTimer) clearTimeout(toastTimer);
  };

  return Object.freeze({ showToast, wakeHud, onFsChange, destroy });
};

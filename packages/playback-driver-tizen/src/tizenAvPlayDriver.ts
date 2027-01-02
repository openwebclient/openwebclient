import { AVPLAY_EVENT, PLATFORM_EVENT } from './events.ts';
import type { EventBus } from '@openwebclient/data-types/runtime';
import { prepareAvPlayWithTimeout } from './avPlayPrepare.ts';
import type {
  TizenAvPlayApiLike,
  TizenAvPlayDriver,
  TizenAvPlayDrmConfig,
  TizenLifecycleGuardLike,
} from './types.ts';

export type {
  TizenAvPlayApiLike,
  TizenAvPlayDriver,
  TizenAvPlayDrmConfig,
  TizenAvPlayListener,
  TizenLifecycleGuardLike,
} from './types.ts';

/**
 * Samsung Tizen `webapis.avplay` native player driver fallback for legacy
 * Tizen 3/4 Smart TV WebViews where Chromium MSE playback is unreliable.
 */
export const createTizenAvPlayDriver = (options: {
  avplay?: TizenAvPlayApiLike | null;
  eventBus?: EventBus | null;
  displayRect?: { x: number; y: number; width: number; height: number };
  lifecycleGuard?: TizenLifecycleGuardLike | null;
  isLive?: boolean;
  wakeTimeoutMs?: number;
  onLiveWakeReanchor?: (streamUrl: string) => Promise<string | void> | string | void;
} = {}): TizenAvPlayDriver => {
  const {
    avplay = null,
    eventBus = null,
    displayRect = { x: 0, y: 0, width: 1920, height: 1080 },
    lifecycleGuard = null,
    isLive = false,
    wakeTimeoutMs = 5000,
    onLiveWakeReanchor,
  } = options;

  let activeUrl = '';
  let activeDrm: TizenAvPlayDrmConfig | undefined;
  let streamIsLive = Boolean(isLive);
  let currentTimeSec = 0;
  let opened = false;
  let suspended = false;

  const safeCloseHandle = (): void => {
    if (!opened || !avplay) return;
    try { avplay.stop(); } catch { /* rfc-allow RFC-001-NO-EMPTY-CATCH: ignore AVPlay INVALID_STATE on stop */ opened = false; }
    try { avplay.close(); } catch { /* rfc-allow RFC-001-NO-EMPTY-CATCH: ignore AVPlay INVALID_STATE on close */ opened = false; }
    opened = false;
    suspended = false;
  };

  const loadInternal = async (
    streamUrl: string,
    drm: TizenAvPlayDrmConfig | undefined,
    nextIsLive: boolean | undefined,
    timeoutMs: number,
  ): Promise<void> => {
    if (!avplay) throw new Error('Tizen AVPlay API is not available on this host');
    safeCloseHandle();

    activeUrl = streamUrl;
    activeDrm = drm;
    if (nextIsLive !== undefined) streamIsLive = nextIsLive;

    avplay.open(streamUrl);
    opened = true;
    avplay.setDisplayRect?.(displayRect.x, displayRect.y, displayRect.width, displayRect.height);

    if (drm && avplay.setDrm) {
      avplay.setDrm(drm.type, 'SetProperties', JSON.stringify({ LicenseServer: drm.licenseServer, ...(drm.customData ? { CustomData: drm.customData } : {}) }));
    }

    avplay.setListener({
      onbufferingstart: () => eventBus?.emit(AVPLAY_EVENT.BUFFERING, { buffering: true }),
      onbufferingprogress: (pct) => eventBus?.emit(AVPLAY_EVENT.BUFFERING_PROGRESS, { percent: pct }),
      onbufferingcomplete: () => eventBus?.emit(AVPLAY_EVENT.BUFFERING, { buffering: false }),
      oncurrentplaytime: (ms) => { currentTimeSec = Math.max(0, ms / 1000); eventBus?.emit(AVPLAY_EVENT.TIMEUPDATE, { currentTimeSec }); },
      onstreamcompleted: () => eventBus?.emit(AVPLAY_EVENT.ENDED, {}),
      onerror: (code) => eventBus?.emit(AVPLAY_EVENT.ERROR, { code }),
    });

    try {
      await prepareAvPlayWithTimeout(avplay, timeoutMs);
    } catch (err: unknown) {
      safeCloseHandle();
      throw err;
    }
  };

  const suspend = (): void => {
    if (!opened || !avplay || suspended) return;
    suspended = true;
    try {
      if (typeof avplay.suspend === 'function') avplay.suspend();
      else avplay.pause();
      eventBus?.emit(AVPLAY_EVENT.SUSPENDED, { currentTimeSec });
    } catch { /* rfc-allow RFC-001-NO-EMPTY-CATCH: ignore AVPlay suspend state mismatch */ suspended = true; }
  };

  const restore = async (): Promise<void> => {
    if (!opened || !avplay || !suspended) return;
    suspended = false;

    if (streamIsLive) {
      safeCloseHandle();
      try {
        const nextUrl = (await onLiveWakeReanchor?.(activeUrl)) || activeUrl;
        await loadInternal(nextUrl, activeDrm, true, wakeTimeoutMs);
        avplay.play();
        eventBus?.emit(AVPLAY_EVENT.LIVE_REANCHORED, { url: nextUrl });
      } catch (err: unknown) {
        safeCloseHandle();
        eventBus?.emit(AVPLAY_EVENT.WAKE_FAILED, { url: activeUrl, error: err instanceof Error ? err.message : String(err) });
        eventBus?.emit(AVPLAY_EVENT.ERROR, { code: 'WAKE_REANCHOR_FAILED' });
      }
      return;
    }

    try {
      if (typeof avplay.restore === 'function') avplay.restore(activeUrl, Math.round(currentTimeSec * 1000), false);
      else avplay.play();
      eventBus?.emit(AVPLAY_EVENT.RESTORED, { currentTimeSec });
    } catch { /* rfc-allow RFC-001-NO-EMPTY-CATCH: ignore AVPlay restore state mismatch */ suspended = false; }
  };

  const stopGuard = lifecycleGuard?.start();
  const offSuspend = eventBus?.on(PLATFORM_EVENT.SUSPEND, () => suspend());
  const offResume = eventBus?.on(PLATFORM_EVENT.RESUME, () => { void restore(); });

  return Object.freeze({
    available: Boolean(avplay),
    load: (url: string, drm?: TizenAvPlayDrmConfig, opts?: { isLive?: boolean }) =>
      loadInternal(url, drm, opts?.isLive, 0),
    play: () => { avplay?.play(); },
    pause: () => { avplay?.pause(); },
    seekToSec: (sec: number) => { const ms = Math.max(0, Math.round(sec * 1000)); currentTimeSec = ms / 1000; avplay?.seekTo(ms); },
    suspend,
    restore,
    stop: () => { if (opened && avplay) { try { avplay.stop(); } catch { /* rfc-allow RFC-001-NO-EMPTY-CATCH: ignore AVPlay INVALID_STATE */ opened = false; } } },
    destroy: () => { offSuspend?.(); offResume?.(); stopGuard?.(); lifecycleGuard?.stop(); safeCloseHandle(); },
    getCurrentTimeSec: () => currentTimeSec,
  });
};

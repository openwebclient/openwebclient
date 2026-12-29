import type { EventBus } from '@openwebclient/data-types/runtime';
import type { TizenAvPlayApiLike, TizenAvPlayDriver } from './types.ts';

export type { TizenAvPlayApiLike, TizenAvPlayDriver, TizenAvPlayListener } from './types.ts';

/**
 * Samsung Tizen `webapis.avplay` native player driver fallback for legacy
 * Tizen 3/4 Smart TV WebViews where Chromium MSE playback is unreliable.
 */
export const createTizenAvPlayDriver = (options: {
  avplay?: TizenAvPlayApiLike | null;
  eventBus?: EventBus | null;
  displayRect?: { x: number; y: number; width: number; height: number };
} = {}): TizenAvPlayDriver => {
  const {
    avplay = null,
    eventBus = null,
    displayRect = { x: 0, y: 0, width: 1920, height: 1080 },
  } = options;

  let activeUrl = '';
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

  const load = async (
    streamUrl: string,
    drm?: { type: 'PLAYREADY' | 'WIDEVINE'; licenseServer: string; customData?: string },
  ): Promise<void> => {
    if (!avplay) throw new Error('Tizen AVPlay API is not available on this host');
    safeCloseHandle();

    activeUrl = streamUrl;
    avplay.open(streamUrl);
    opened = true;
    avplay.setDisplayRect?.(displayRect.x, displayRect.y, displayRect.width, displayRect.height);

    if (drm && avplay.setDrm) {
      avplay.setDrm(
        drm.type,
        'SetProperties',
        JSON.stringify({
          LicenseServer: drm.licenseServer,
          ...(drm.customData ? { CustomData: drm.customData } : {}),
        }),
      );
    }

    avplay.setListener({
      onbufferingstart: () => eventBus?.emit('avplay:buffering', { buffering: true }),
      onbufferingprogress: (pct) => eventBus?.emit('avplay:buffering-progress', { percent: pct }),
      onbufferingcomplete: () => eventBus?.emit('avplay:buffering', { buffering: false }),
      oncurrentplaytime: (ms) => {
        currentTimeSec = Math.max(0, ms / 1000);
        eventBus?.emit('avplay:timeupdate', { currentTimeSec });
      },
      onstreamcompleted: () => eventBus?.emit('avplay:ended', {}),
      onerror: (code) => eventBus?.emit('avplay:error', { code }),
    });

    try {
      await new Promise<void>((resolve, reject) => {
        avplay.prepareAsync(resolve, (err) => reject(err instanceof Error ? err : new Error(String(err))));
      });
    } catch (err: unknown) {
      safeCloseHandle();
      throw err;
    }
  };

  const play = (): void => { avplay?.play(); };
  const pause = (): void => { avplay?.pause(); };

  const suspend = (): void => {
    if (!opened || !avplay || suspended) return;
    suspended = true;
    try {
      if (typeof avplay.suspend === 'function') avplay.suspend();
      else avplay.pause();
      eventBus?.emit('avplay:suspended', { currentTimeSec });
    } catch {
      /* rfc-allow RFC-001-NO-EMPTY-CATCH: ignore AVPlay suspend state mismatch */
      suspended = true;
    }
  };

  const restore = (): void => {
    if (!opened || !avplay || !suspended) return;
    suspended = false;
    try {
      if (typeof avplay.restore === 'function') {
        avplay.restore(activeUrl, Math.round(currentTimeSec * 1000), false);
      } else {
        avplay.play();
      }
      eventBus?.emit('avplay:restored', { currentTimeSec });
    } catch {
      /* rfc-allow RFC-001-NO-EMPTY-CATCH: ignore AVPlay restore state mismatch */
      suspended = false;
    }
  };

  const seekToSec = (sec: number): void => {
    const ms = Math.max(0, Math.round(sec * 1000));
    currentTimeSec = ms / 1000;
    avplay?.seekTo(ms);
  };

  const stop = (): void => {
    if (!opened || !avplay) return;
    try { avplay.stop(); } catch { /* rfc-allow RFC-001-NO-EMPTY-CATCH: ignore AVPlay INVALID_STATE */ opened = false; }
  };

  const destroy = (): void => {
    safeCloseHandle();
  };

  return Object.freeze({
    available: Boolean(avplay),
    load,
    play,
    pause,
    seekToSec,
    suspend,
    restore,
    stop,
    destroy,
    getCurrentTimeSec: () => currentTimeSec,
  });
};

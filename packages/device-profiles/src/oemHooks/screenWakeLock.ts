import type { EventBus } from '@openwebclient/data-types/runtime';

/** Structural W3C `WakeLockSentinel` subset returned by `navigator.wakeLock.request('screen')`. */
export interface WakeLockSentinelLike {
  released?: boolean;
  release(): Promise<void>;
  addEventListener?(type: string, fn: () => void): void;
  removeEventListener?(type: string, fn: () => void): void;
}

/** Structural W3C `navigator.wakeLock` API subset. */
export interface NavigatorWakeLockLike {
  request(type: 'screen'): Promise<WakeLockSentinelLike>;
}

/** Structural Samsung Tizen `webapis.appcommon` screensaver toggle API. */
export interface TizenAppCommonLike {
  setScreenSaver(state: number): void;
}

/** Structural document visibility subset for automatic W3C Wake Lock re-acquisition. */
export interface WakeLockDocumentLike {
  hidden?: boolean;
  visibilityState?: string;
  addEventListener?(type: string, fn: () => void): void;
  removeEventListener?(type: string, fn: () => void): void;
}

/** Controller preventing Smart TV / mobile dimming and timer throttling during active playback. */
export interface ScreenWakeLockController {
  isActive(): boolean;
  acquire(): Promise<boolean>;
  release(): Promise<void>;
  destroy(): Promise<void>;
}

const TIZEN_SCREENSAVER_OFF = 0;
const TIZEN_SCREENSAVER_ON = 1;

const resolveNativeWakeLock = (): NavigatorWakeLockLike | null => {
  if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return null;
  const candidate = Reflect.get(navigator, 'wakeLock');
  if (!candidate || typeof candidate !== 'object' || !('request' in candidate) || typeof candidate.request !== 'function') {
    return null;
  }
  return { request: (type) => Reflect.apply(candidate.request, candidate, [type]) };
};

/**
 * Prevents Smart TV / mobile dimming and background timer throttling during long-form video playback
 * via W3C Screen Wake Lock API (with automatic `visibilitychange` re-acquire) or Tizen `webapis.appcommon`.
 */
export const createScreenWakeLockController = (options: {
  eventBus?: EventBus | null;
  wakeLockApi?: NavigatorWakeLockLike | null;
  tizenAppCommon?: TizenAppCommonLike | null;
  documentTarget?: WakeLockDocumentLike | null;
} = {}): ScreenWakeLockController => {
  const { eventBus = null } = options;
  const wakeLockApi = options.wakeLockApi !== undefined ? options.wakeLockApi : resolveNativeWakeLock();
  const tizenAppCommon = options.tizenAppCommon ?? null;
  const doc: WakeLockDocumentLike | null =
    options.documentTarget !== undefined
      ? options.documentTarget
      : (typeof document !== 'undefined' ? document : null);

  let desired = false;
  let active = false;
  let sentinel: WakeLockSentinelLike | null = null;
  let listening = false;

  const onVisibilityChange = (): void => {
    const visible = !doc?.hidden && doc?.visibilityState !== 'hidden';
    if (visible && desired && !active) void acquire();
  };

  const ensureVisibilityHook = (): void => {
    if (listening || !doc?.addEventListener) return;
    doc.addEventListener('visibilitychange', onVisibilityChange);
    listening = true;
  };

  const acquire = async (): Promise<boolean> => {
    desired = true;
    ensureVisibilityHook();

    if (tizenAppCommon && typeof tizenAppCommon.setScreenSaver === 'function') {
      try {
        tizenAppCommon.setScreenSaver(TIZEN_SCREENSAVER_OFF);
        active = true;
        eventBus?.emit('platform:wakelock-acquired', { backend: 'tizen-appcommon' });
        return true;
      } catch {
        /* rfc-allow RFC-001-NO-EMPTY-CATCH: Fall through to W3C Wake Lock when Tizen API rejects */
        active = false;
      }
    }

    if (wakeLockApi && typeof wakeLockApi.request === 'function') {
      try {
        sentinel = await wakeLockApi.request('screen');
        active = true;
        sentinel.addEventListener?.('release', () => { active = false; });
        eventBus?.emit('platform:wakelock-acquired', { backend: 'w3c-wakelock' });
        return true;
      } catch {
        active = false;
        return false;
      }
    }

    return false;
  };

  const release = async (): Promise<void> => {
    desired = false;
    active = false;

    if (tizenAppCommon && typeof tizenAppCommon.setScreenSaver === 'function') {
      try { tizenAppCommon.setScreenSaver(TIZEN_SCREENSAVER_ON); } catch { /* rfc-allow RFC-001-NO-EMPTY-CATCH: Ignore Tizen screensaver restore errors */ active = false; }
    }

    if (sentinel) {
      const ref = sentinel;
      sentinel = null;
      try { await ref.release(); } catch { /* rfc-allow RFC-001-NO-EMPTY-CATCH: Ignore already-released WakeLockSentinel errors */ active = false; }
    }

    eventBus?.emit('platform:wakelock-released', {});
  };

  const destroy = async (): Promise<void> => {
    if (listening && doc?.removeEventListener) {
      doc.removeEventListener('visibilitychange', onVisibilityChange);
      listening = false;
    }
    await release();
  };

  return Object.freeze({ isActive: () => active, acquire, release, destroy });
};

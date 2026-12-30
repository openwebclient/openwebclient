/** Default Samsung Tizen hardware playback keys that must be registered to reach `keydown`. */
export const DEFAULT_TIZEN_MEDIA_KEYS: readonly string[] = Object.freeze([
  'MediaPlay',
  'MediaPause',
  'MediaPlayPause',
  'MediaStop',
  'MediaRewind',
  'MediaFastForward',
]);

/** Structural subset of Samsung `tizen.tvinputdevice` key registration API. */
export interface TizenTvInputDeviceLike {
  registerKeyBatch?(keys: readonly string[], onSuccess?: () => void, onError?: (err: unknown) => void): void;
  unregisterKeyBatch?(keys: readonly string[], onSuccess?: () => void, onError?: (err: unknown) => void): void;
  registerKey?(keyName: string): void;
  unregisterKey?(keyName: string): void;
}

/** Handle returned by `registerTizenMediaKeys` exposing registered keys and idempotent teardown. */
export interface TizenMediaKeyRegistration {
  readonly registeredKeys: readonly string[];
  readonly usedBatchApi: boolean;
  unregister(): void;
}

const isTizenTvInputDevice = (v: unknown): v is TizenTvInputDeviceLike => {
  return Boolean(v && typeof v === 'object' && ('registerKeyBatch' in v || 'registerKey' in v));
};

const hasTizen = (g: unknown): g is { tizen?: { tvinputdevice?: unknown } } =>
  Boolean(g && typeof g === 'object' && 'tizen' in g);

const resolveGlobalTizenInputDevice = (): TizenTvInputDeviceLike | null => {
  const g: unknown = typeof globalThis !== 'undefined' ? globalThis : null;
  if (!hasTizen(g)) return null;
  const dev = g.tizen?.tvinputdevice;
  return isTizenTvInputDevice(dev) ? dev : null;
};

/**
 * Registers Samsung Tizen remote playback keys (`MediaPlay`, `MediaPause`, `MediaStop`, etc.)
 * via `tizen.tvinputdevice.registerKeyBatch` (or per-key `registerKey` on legacy Tizen 2.4/3.0).
 */
export const registerTizenMediaKeys = (options: {
  tvInputDevice?: TizenTvInputDeviceLike | null;
  keys?: readonly string[];
} = {}): TizenMediaKeyRegistration => {
  const keys = options.keys && options.keys.length > 0 ? [...options.keys] : [...DEFAULT_TIZEN_MEDIA_KEYS];
  const api = options.tvInputDevice !== undefined ? options.tvInputDevice : resolveGlobalTizenInputDevice();

  if (!api) {
    return Object.freeze({ registeredKeys: Object.freeze([]), usedBatchApi: false, unregister: () => {} });
  }

  let unregistered = false;
  let usedBatchApi = false;
  const registered: string[] = [];

  if (typeof api.registerKeyBatch === 'function') {
    try {
      api.registerKeyBatch(keys);
      usedBatchApi = true;
      registered.push(...keys);
    } catch {
      /* rfc-allow RFC-001-NO-EMPTY-CATCH: Fall back to individual key registration when batch throws on legacy firmware */
      usedBatchApi = false;
    }
  }

  if (!usedBatchApi && typeof api.registerKey === 'function') {
    for (const key of keys) {
      try {
        api.registerKey(key);
        registered.push(key);
      } catch {
        /* rfc-allow RFC-001-NO-EMPTY-CATCH: Ignore unsupported firmware keys while registering remaining playback keys */
        continue;
      }
    }
  }

  return Object.freeze({
    registeredKeys: Object.freeze(registered),
    usedBatchApi,
    unregister() {
      if (unregistered || registered.length === 0) return;
      unregistered = true;

      if (usedBatchApi && typeof api.unregisterKeyBatch === 'function') {
        try {
          api.unregisterKeyBatch(registered);
          return;
        } catch {
          /* rfc-allow RFC-001-NO-EMPTY-CATCH: Fall through to per-key unregister on batch failure */
          usedBatchApi = false;
        }
      }
      if (typeof api.unregisterKey === 'function') {
        for (const key of registered) {
          try {
            api.unregisterKey(key);
          } catch {
            /* rfc-allow RFC-001-NO-EMPTY-CATCH: Ignore firmware cleanup errors on teardown */
            continue;
          }
        }
      }
    },
  });
};

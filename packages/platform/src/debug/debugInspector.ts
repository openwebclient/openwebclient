import { DEBUG_SLICE_KEY, isDebugSliceKey, type DebugSliceKey } from './constants.ts';
import { isSensitiveKey, redactSensitiveValue } from './redactSensitive.ts';
import type {
  DebugAppInfo,
  DebugHelpEntry,
  DebugInspectorApi,
  DebugInspectorHandle,
  DebugInspectorOptions,
  DebugStateListener,
} from './types.ts';

const GLOBAL_KEY = '__OPENCLIENT_DEBUG__';
const EMPTY: readonly unknown[] = Object.freeze([]);
const HELP_SPEC: ReadonlyArray<readonly [string, string]> = [
  ['dispatch', 'Dispatch action (requires allowMutations)'],
  ['getAppInfo', 'App and inspector metadata'],
  ['getAppState', 'Unified redacted app/store/player/device/flags snapshot'],
  ['getDevice', 'Redacted device snapshot'],
  ['getFlags', 'Redacted feature flags snapshot'],
  ['getPlayer', 'Redacted player snapshot'],
  ['getSlice', 'Redacted slice by key from store or app state'],
  ['getStore', 'Redacted store snapshot'],
  ['help', 'Sorted inspector methods and descriptions'],
  ['recentActions', 'Redacted bounded recent actions'],
  ['subscribe', 'Subscribe to redacted updates (requires allowMutations)'],
];
const HELP_ENTRIES: readonly DebugHelpEntry[] = Object.freeze(
  HELP_SPEC.map(([method, description]) => Object.freeze({ method, description })),
);

const resolveCapacity = (allow: boolean, constrained: boolean, max?: number): number => {
  if (!allow) return 0;
  if (max === undefined) return constrained ? 0 : 50;
  if (Number.isNaN(max) || max <= 0) return 0;
  return Number.isFinite(max) ? Math.min(500, Math.floor(max)) : 500;
};

/**
 * Installs a thin, on-demand, redacted console debug inspector onto
 * `runtimeGlobal[globalKey ?? '__OPENCLIENT_DEBUG__']` with mutations disabled by default.
 */
export const installDebugInspector = (options: DebugInspectorOptions = {}): DebugInspectorHandle => {
  const { enabled = true, allowMutations = false, constrained = false } = options;
  const host: object | null =
    options.runtimeGlobal !== undefined ? options.runtimeGlobal : typeof globalThis !== 'undefined' ? globalThis : null;
  if (!enabled || !host) return { api: null, recordAction: () => {}, uninstall: () => {} };

  const globalKey = options.globalKey ?? GLOBAL_KEY;
  const extra = options.extraSensitiveKeys;
  const capacity = resolveCapacity(allowMutations, constrained, options.maxActionHistory);
  const history: unknown[] = [];

  const unsubs = new Set<() => void>();
  const listeners = new Set<DebugStateListener>();
  const redact = (v: unknown): unknown => redactSensitiveValue(v, extra);
  const read = (fn?: () => unknown): unknown => (fn ? redact(fn()) : undefined);

  const getAppInfo = (): DebugAppInfo =>
    Object.freeze({
      appName: isSensitiveKey('appName', extra) ? '[REDACTED]' : (options.appName ?? 'OpenClient'),
      version: isSensitiveKey('version', extra) ? '[REDACTED]' : (options.version ?? '0.0.0'),
      commitSha: isSensitiveKey('commitSha', extra) ? '[REDACTED]' : (options.commitSha ?? 'unknown'),
      inspectorVersion: '1.0',
    });

  const getStore = (): unknown => read(options.getStoreState);
  const getPlayer = (): unknown => read(options.getPlayerState);
  const getDevice = (): unknown => read(options.getDeviceState);
  const getFlags = (): unknown => read(options.getFlagsState);

  const appSlices: Readonly<Record<DebugSliceKey, () => unknown>> = {
    [DEBUG_SLICE_KEY.APP]: getAppInfo,
    [DEBUG_SLICE_KEY.STORE]: getStore,
    [DEBUG_SLICE_KEY.PLAYER]: getPlayer,
    [DEBUG_SLICE_KEY.DEVICE]: getDevice,
    [DEBUG_SLICE_KEY.FLAGS]: getFlags,
  };

  const getSlice = (key: string): unknown => {
    const store = options.getStoreState?.();
    if (store !== null && typeof store === 'object' && Object.hasOwn(store, key)) {
      return isSensitiveKey(key, extra) ? '[REDACTED]' : redact(Reflect.get(store, key));
    }
    const val = isDebugSliceKey(key) ? appSlices[key]() : undefined;
    return val === undefined ? undefined : isSensitiveKey(key, extra) ? '[REDACTED]' : val;
  };

  const recordAction = (action: unknown): void => {
    if (!allowMutations) return;
    const entry = redact(action);
    if (capacity > 0) {
      if (history.length >= capacity) history.shift();
      history.push(entry);
    }
    for (const fn of listeners) fn(entry);
  };

  const api: DebugInspectorApi = Object.freeze({
    version: '1.0',
    getAppInfo,
    getStore,
    getAppState: () =>
      redact({
        app: getAppInfo(), store: options.getStoreState?.(),
        player: options.getPlayerState?.(), device: options.getDeviceState?.(), flags: options.getFlagsState?.(),
      }),
    getSlice,
    getPlayer,
    getDevice,
    getFlags,
    help: () => HELP_ENTRIES,
    subscribe: (listener: DebugStateListener): (() => void) => {
      if (!allowMutations) return () => {};
      if (options.subscribe) {
        const inner = options.subscribe((snap: unknown) => listener(redact(snap)));
        const off = (): void => { unsubs.delete(off); inner(); };
        unsubs.add(off);
        return off;
      }
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    recentActions: (limit?: number): readonly unknown[] => {
      if (!allowMutations || capacity <= 0) return EMPTY;
      if (limit === undefined || limit === Infinity) return Object.freeze(history.slice());
      return Number.isNaN(limit) || limit <= 0 ? EMPTY : Object.freeze(history.slice(-Math.floor(limit)));
    },
    dispatch: (action: unknown): unknown => {
      if (!allowMutations) throw new Error('Mutations disabled: enable allowMutations or ?debug=1');
      recordAction(action);
      return options.dispatch ? options.dispatch(action) : undefined;
    },
  });

  Reflect.set(host, globalKey, api);
  return {
    api,
    recordAction,
    uninstall: () => {
      for (const off of unsubs) off();
      unsubs.clear();
      listeners.clear();
      history.length = 0;
      if (Reflect.get(host, globalKey) === api) Reflect.deleteProperty(host, globalKey);
    },
  };
};

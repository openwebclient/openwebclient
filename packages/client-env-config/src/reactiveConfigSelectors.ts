import type {
  OpenClientEnvConfig,
  ResolvedClientEnvConfig,
} from '@openwebclient/data-types/env';
import type {
  EnvBackendRouteResult,
  ReactiveRuntimeConfigSlice,
  RuntimeConfigStateHolder,
  RuntimeConfigTransitionReason,
  RuntimeConfigUpdatedDetail,
  ServerConnectionProfile,
} from '@openwebclient/data-types/reactive-config';
import type { ReactiveStore } from '@openwebclient/data-types/runtime';

export type {
  ReactiveRuntimeConfigSlice,
  RuntimeConfigStateHolder,
  RuntimeConfigTransitionReason,
  RuntimeConfigUpdatedDetail,
};

/** Canonical EventBus topic names triggering reactive `runtimeConfig` recomputation and updates. */
export const RUNTIME_CONFIG_EVENTS = Object.freeze({
  LOCATION_CHANGED: 'config:location-changed',
  SERVER_SWITCHED: 'config:server-switched',
  SERVER_PROFILE_CHANGED: 'config:server-profile-changed',
  DEVICE_CONTEXT_CHANGED: 'config:device-context-changed',
  OVERLAY_APPLIED: 'config:overlay-applied',
  OVERRIDES_UPDATED: 'config:overrides-updated',
  RESET: 'config:reset',
  UPDATED: 'config:updated',
} as const);

const isReactiveRuntimeConfigSlice = (value: unknown): value is ReactiveRuntimeConfigSlice => {
  return Boolean(
    value &&
      typeof value === 'object' &&
      typeof Reflect.get(value, 'revision') === 'number' &&
      Reflect.get(value, 'resolved') &&
      Reflect.get(value, 'route'),
  );
};

/** Selects the full `ReactiveRuntimeConfigSlice` from a state snapshot (`RFC-001` selector). */
export const selectRuntimeConfig = (
  state?: RuntimeConfigStateHolder | Record<string, unknown> | null,
): ReactiveRuntimeConfigSlice | null => {
  if (!state || typeof state !== 'object') return null;
  const slice = Reflect.get(state, 'runtimeConfig');
  return isReactiveRuntimeConfigSlice(slice) ? slice : null;
};

/** Selects the resolved finite-state `OpenClientEnvConfig` envelope from state (`RFC-001` selector). */
export const selectResolvedEnvConfig = (
  state?: RuntimeConfigStateHolder | Record<string, unknown> | null,
): ResolvedClientEnvConfig<OpenClientEnvConfig> | null => {
  return selectRuntimeConfig(state)?.resolved ?? null;
};

/** Selects the active backend/middleware `EnvBackendRouteResult` from state (`RFC-001` selector). */
export const selectActiveBackendRoute = (
  state?: RuntimeConfigStateHolder | Record<string, unknown> | null,
): EnvBackendRouteResult | null => {
  return selectRuntimeConfig(state)?.route ?? null;
};

/** Selects the active secret-free `ServerConnectionProfile` from state (`RFC-001` selector). */
export const selectActiveServerProfile = (
  state?: RuntimeConfigStateHolder | Record<string, unknown> | null,
): ServerConnectionProfile | null => {
  return selectRuntimeConfig(state)?.activeProfile ?? null;
};

/** Selects the monotonic `runtimeConfig` revision counter (returns `0` before hydration). */
export const selectRuntimeConfigRevision = (
  state?: RuntimeConfigStateHolder | Record<string, unknown> | null,
): number => {
  return selectRuntimeConfig(state)?.revision ?? 0;
};

/** Reads `ReactiveRuntimeConfigSlice` from any `ReactiveStore` via immediate selector subscription. */
export const selectRuntimeConfigFromStore = <TState extends Record<string, unknown>>(
  store: Pick<ReactiveStore<TState>, 'select'>,
): ReactiveRuntimeConfigSlice | null => {
  let snapshot: ReactiveRuntimeConfigSlice | null = null;
  const unsubscribe = store.select(
    (state) => selectRuntimeConfig(state),
    (next) => { snapshot = next; },
    { immediate: true },
  );
  unsubscribe();
  return snapshot;
};

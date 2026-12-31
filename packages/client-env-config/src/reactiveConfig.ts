import { STORE_ACTIONS } from '@openwebclient/core';
import type { ChooseClientEnvConfigOptions, OpenClientEnvConfig, ResolvedClientEnvConfig, RuntimeEnvSignals, SignedRuntimeConfigOverlay } from '@openwebclient/data-types/env';
import type {
  ReactiveRuntimeConfigSlice,
  RuntimeConfigTransitionReason,
  RuntimeConfigUpdatedDetail,
  ServerConnectionProfile,
} from '@openwebclient/data-types/reactive-config';
import type { EventBus, ReactiveStore, Unsubscribe } from '@openwebclient/data-types/runtime';
import { assertNoEmbeddedSecrets } from './envAllowlist.ts';
import { createClientEnvEvaluator } from './evaluator.ts';
import { RUNTIME_CONFIG_EVENTS } from './reactiveConfigSelectors.ts';
import { selectEnvBackendRoute } from './runtimeProfiles.ts';
import { applyVerifiedRuntimeOverlay } from './signedOverlay.ts';

export {
  RUNTIME_CONFIG_EVENTS, selectActiveBackendRoute, selectActiveServerProfile, selectResolvedEnvConfig, selectRuntimeConfig,
  selectRuntimeConfigFromStore, selectRuntimeConfigRevision, type ReactiveRuntimeConfigSlice, type RuntimeConfigStateHolder,
  type RuntimeConfigTransitionReason, type RuntimeConfigUpdatedDetail
} from './reactiveConfigSelectors.ts';

/** Options configuring `createReactiveRuntimeConfig`. */
export interface CreateReactiveRuntimeConfigOptions {
  readonly store: ReactiveStore;
  readonly eventBus?: EventBus | null;
  readonly evaluatorOptions?: ChooseClientEnvConfigOptions<OpenClientEnvConfig>;
  readonly initialSignals?: RuntimeEnvSignals;
  readonly initialProfile?: ServerConnectionProfile | null;
  readonly initialDeviceTargetId?: string | null;
  readonly allowedHosts?: ReadonlyArray<string>;
  readonly providerKind?: 'jellyfin' | 'ott';
  readonly now?: () => string;
}

/** Reactive lifecycle controller keeping `store.runtimeConfig` synchronized across env/server/device transitions. */
export interface ReactiveRuntimeConfigController {
  getSnapshot(): ReactiveRuntimeConfigSlice;
  setLocation(href: string | null): ReactiveRuntimeConfigSlice;
  setServerProfile(profile: ServerConnectionProfile | null): ReactiveRuntimeConfigSlice;
  setDeviceTarget(deviceTargetId: string | null): ReactiveRuntimeConfigSlice;
  setOverrides(signals: Partial<RuntimeEnvSignals>): ReactiveRuntimeConfigSlice;
  applyOverlay(
    overlay: SignedRuntimeConfigOverlay<Partial<OpenClientEnvConfig>>,
    secretKey: string,
  ): Promise<ReactiveRuntimeConfigSlice>;
  reset(): ReactiveRuntimeConfigSlice;
  dispose(): void;
}

const stableKey = (s: Omit<ReactiveRuntimeConfigSlice, 'revision' | 'lastReason' | 'updatedAt'>): string =>
  JSON.stringify({ resolved: s.resolved, route: s.route, signals: s.signals, activeProfile: s.activeProfile, deviceTargetId: s.deviceTargetId });

const readStringField = (detail: unknown, key: string): string | null | undefined => {
  if (typeof detail === 'string') return detail;
  if (!detail || typeof detail !== 'object') return undefined;
  const val = Reflect.get(detail, key);
  return typeof val === 'string' || val === null ? val : undefined;
};

/** Creates a store-backed reactive runtime config controller reusing existing env-config and contract types. */
export const createReactiveRuntimeConfig = (options: CreateReactiveRuntimeConfigOptions): ReactiveRuntimeConfigController => {
  const { store, eventBus = null, evaluatorOptions = {}, allowedHosts, providerKind } = options;
  const now = options.now ?? (() => new Date().toISOString());
  const evaluator = createClientEnvEvaluator(evaluatorOptions);

  let signals: RuntimeEnvSignals = { ...(options.initialSignals ?? {}) };
  let activeProfile: ServerConnectionProfile | null = options.initialProfile ? Object.freeze({ ...options.initialProfile }) : null;
  let deviceTargetId: string | null = options.initialDeviceTargetId ?? null;
  let overlayResolved: ResolvedClientEnvConfig<OpenClientEnvConfig> | null = null;
  if (activeProfile) assertNoEmbeddedSecrets(activeProfile, 'runtimeConfig.activeProfile');

  const buildCore = () => ({
    resolved: overlayResolved ?? evaluator.evaluate(signals),
    route: selectEnvBackendRoute({
      ...(signals.href !== undefined ? { href: signals.href } : {}),
      ...(signals.clientEnvOverride !== undefined ? { clientEnvOverride: signals.clientEnvOverride } : {}),
      ...(evaluatorOptions.rootConfig ? { rootConfig: evaluatorOptions.rootConfig } : {}),
      ...(allowedHosts ? { allowedHosts } : {}),
      ...(providerKind ? { providerKind } : {}),
      activeProfile,
    }),
    signals: Object.freeze({ ...signals }),
    activeProfile,
    deviceTargetId,
  });

  let revision = 1;
  let currentSlice: ReactiveRuntimeConfigSlice = Object.freeze({ ...buildCore(), revision, lastReason: 'init', updatedAt: now() });
  store.dispatch(STORE_ACTIONS.STATE_PATCH, { runtimeConfig: currentSlice });

  const commit = (reason: RuntimeConfigTransitionReason): ReactiveRuntimeConfigSlice => {
    const coreState = buildCore();
    if (stableKey(coreState) === stableKey(currentSlice)) return currentSlice;

    const previous = currentSlice;
    revision += 1;
    currentSlice = Object.freeze({ ...coreState, revision, lastReason: reason, updatedAt: now() });
    store.dispatch(STORE_ACTIONS.STATE_PATCH, { runtimeConfig: currentSlice });

    eventBus?.emit<RuntimeConfigUpdatedDetail>(RUNTIME_CONFIG_EVENTS.UPDATED, { previous, current: currentSlice, reason });
    return currentSlice;
  };

  const unsubs: Unsubscribe[] = [];
  const controller: ReactiveRuntimeConfigController = Object.freeze({
    getSnapshot: () => currentSlice,
    setLocation: (href: string | null) => { overlayResolved = null; signals = { ...signals, href }; return commit('location-changed'); },
    setServerProfile: (profile: ServerConnectionProfile | null) => {
      if (profile) assertNoEmbeddedSecrets(profile, 'runtimeConfig.serverProfile');
      const previous = activeProfile;
      activeProfile = profile ? Object.freeze({ ...profile }) : null;
      const next = commit('server-switched');
      if (previous?.id !== activeProfile?.id || previous?.defaultThemeId !== activeProfile?.defaultThemeId || previous?.defaultDisplayMode !== activeProfile?.defaultDisplayMode) {
        eventBus?.emit(RUNTIME_CONFIG_EVENTS.SERVER_PROFILE_CHANGED, { previous, current: activeProfile });
      }
      return next;
    },
    setDeviceTarget: (next: string | null) => { deviceTargetId = next; return commit('device-context-changed'); },
    setOverrides: (patch: Partial<RuntimeEnvSignals>) => { overlayResolved = null; signals = { ...signals, ...patch }; return commit('overrides-updated'); },
    async applyOverlay(overlay: SignedRuntimeConfigOverlay<Partial<OpenClientEnvConfig>>, secretKey: string) {
      overlayResolved = await applyVerifiedRuntimeOverlay(evaluator.evaluate(signals), overlay, secretKey);
      return commit('overlay-applied');
    },
    reset: () => {
      overlayResolved = null;
      signals = { ...(options.initialSignals ?? {}) };
      activeProfile = options.initialProfile ? Object.freeze({ ...options.initialProfile }) : null;
      deviceTargetId = options.initialDeviceTargetId ?? null;
      return commit('reset');
    },
    dispose: () => { while (unsubs.length > 0) unsubs.pop()?.(); },
  });

  if (eventBus) {
    unsubs.push(
      eventBus.on(RUNTIME_CONFIG_EVENTS.LOCATION_CHANGED, (d) => { const h = readStringField(d, 'href'); if (h !== undefined) controller.setLocation(h); }),
      eventBus.on<ServerConnectionProfile | null>(RUNTIME_CONFIG_EVENTS.SERVER_SWITCHED, (p) => { if (p === null || (p && typeof p === 'object')) controller.setServerProfile(p); }),
      eventBus.on(RUNTIME_CONFIG_EVENTS.DEVICE_CONTEXT_CHANGED, (d) => { const t = readStringField(d, 'targetId'); if (t !== undefined) controller.setDeviceTarget(t); }),
      eventBus.on<Partial<RuntimeEnvSignals>>(RUNTIME_CONFIG_EVENTS.OVERRIDES_UPDATED, (p) => { if (p && typeof p === 'object') controller.setOverrides(p); }),
      eventBus.on(RUNTIME_CONFIG_EVENTS.RESET, () => { controller.reset(); }),
    );
  }
  return controller;
};

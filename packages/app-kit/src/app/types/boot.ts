import type { BootMountContext, SpaBootPassthroughOptions } from '@build-once-spa/app-boot';
import type { ClientRouter } from '@build-once-spa/client-router';
import type { ClientState, EventBus, ReactiveStore } from '@openwebclient/core';
import type { DeviceContext } from '@openwebclient/platform';
import type { InputManager } from '@openwebclient/platform/input';
import type { SpatialDomNavigator } from '@openwebclient/platform/spatialDomNavigator';
import type { AppViewId, BoundRoute } from '../../routing/index.ts';
import type { RouteOpsSignalsSinkLike } from '../../shell/index.ts';
import type { ChunkRecoveryOptions } from '../routeChunkRecovery.ts';
import type {
  MountOpenClientShellOptions,
  MountedOpenClientShell,
  ShellUtilityStateInput,
  ShellUtilityStateResult,
} from './shell.ts';

/** Shell DOM elements resolved during the `mount` phase for `createMediaAppBoot`. */
export interface MediaBootShellElements {
  readonly viewHostEl?: HTMLElement | null;
  readonly mainEl?: HTMLElement | null;
  readonly shellEl?: MountOpenClientShellOptions['shellEl'];
  readonly navEl?: MountOpenClientShellOptions['navEl'];
}

/** Opt-in telemetry plugin returned by `MediaAppBootOptions.createTelemetry`. */
export interface MediaAppTelemetryPlugin<TSink extends RouteOpsSignalsSinkLike = RouteOpsSignalsSinkLike> {
  readonly opsSignals: TSink;
  readonly getMountedCount?: () => number;
  readonly getReclaimedCount?: () => number;
}

/**
 * Configuration options for `createMediaAppBoot`.
 *
 * Inherits `@build-once-spa/app-boot` passthrough lifecycle hooks via
 * `SpaBootPassthroughOptions`: `env`, `start`, `dispose`, `onPhase`,
 * `pageHideTarget`, and `now`.
 */
export interface MediaAppBootOptions<
  TEnv = undefined,
  TCtx = unknown,
  TView extends AppViewId = AppViewId,
  TSink extends RouteOpsSignalsSinkLike = RouteOpsSignalsSinkLike,
> extends SpaBootPassthroughOptions<TEnv, void, MediaAppBootServices<TView, TSink>, MediaAppBootMounted<TCtx, TView>> {
  // Required
  /** [services] Application identifier passed to telemetry initialization. */
  readonly appName: string;
  /** [prepare][services][routing] Bound route definitions compiled for routing and preloading. */
  readonly routes: ReadonlyArray<BoundRoute<TCtx, TView>>;
  /** [mount] Resolves shell host DOM elements once during shell mounting. */
  readonly getShellElements: (env: NoInfer<TEnv>) => MediaBootShellElements;

  // Shell
  /** [prepare][mount] Navigation items validated against `routes` and rendered in shell nav. */
  readonly navItems?: MountOpenClientShellOptions<TCtx, TView>['navItems'];
  /** [prepare] Async hook to register custom elements before mounting. */
  readonly registerShellComponents?: (() => Promise<unknown>) | undefined;
  /** [prepare] Synchronous hook to initialize theme tokens before mounting. */
  readonly initTheme?: (() => void) | undefined;
  /** [mount] Callback invoked when shell display state synchronizes. */
  readonly onDisplaySync?: MountOpenClientShellOptions<TCtx, TView>['onDisplaySync'];
  /** [mount] Callback invoked when navigating away from a mounted view. */
  readonly onLeaveView?: ((previousView: TView, nextView: TView, env: NoInfer<TEnv>) => void) | undefined;
  /** [mount] Callback invoked when shell utility controls change state. */
  readonly onUtilityState?: ((opts: ShellUtilityStateInput<TView>, env: NoInfer<TEnv>) => ShellUtilityStateResult | void) | undefined;

  // Navigation
  /** [mount] Retry/reload policy for lazy route chunk load failures. */
  readonly chunkRecovery?: ChunkRecoveryOptions | undefined;
  /** [routing] Hook invoked after preloading the initial matched route. */
  readonly onPreloadView?: ((
    view: TView,
    ctx: BootMountContext<NoInfer<TEnv>, void, MediaAppBootServices<TView, TSink>, MediaAppBootMounted<TCtx, TView>>,
  ) => Promise<unknown> | void) | undefined;

  // Platform & Telemetry
  /** [services] Resolves the initial device target ID before platform runtime creation. */
  readonly getInitialTargetId?: ((env: NoInfer<TEnv>) => string) | undefined;
  /** [mount] Resolves the target `Document` for input modality DOM attachment. */
  readonly getTargetDocument?: ((env: NoInfer<TEnv>) => Document | null) | undefined;
  /** [services] Opt-in factory creating the route ops telemetry plugin. */
  readonly createTelemetry?: ((ctx: { readonly appName: string; readonly targetId: string }) => MediaAppTelemetryPlugin<TSink>) | undefined;
}

/** DOM-free core media services created during the `services` phase of `createMediaAppBoot`. */
export interface MediaAppBootServices<
  TView extends AppViewId = AppViewId,
  TSink extends RouteOpsSignalsSinkLike = RouteOpsSignalsSinkLike,
> {
  readonly eventBus: EventBus;
  readonly store: ReactiveStore<ClientState>;
  readonly router: ClientRouter<TView>;
  readonly telemetry: MediaAppTelemetryPlugin<TSink> | null;
  readonly opsSignals: TSink | null;
  readonly getDeviceContext: () => DeviceContext;
  readonly getInputManager: () => InputManager;
  readonly attachModalityDom: (targetDocument: EventTarget | null) => void;
  readonly switchDeviceTarget: (targetId: string) => DeviceContext;
}

/** Mounted shell and spatial navigator state returned during the `mount` phase of `createMediaAppBoot`. */
export interface MediaAppBootMounted<TCtx = unknown, TView extends AppViewId = AppViewId> {
  readonly shell: MountedOpenClientShell<TCtx, TView>;
  readonly spatialNav: SpatialDomNavigator | null;
}

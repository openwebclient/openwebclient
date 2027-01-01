import type { BootMountContext, SpaBootPipelineOptions } from '@build-once-spa/app-boot';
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

/** Configuration options for `createMediaAppBoot`. */
export interface MediaAppBootOptions<
  TEnv = undefined,
  TCtx = unknown,
  TView extends AppViewId = AppViewId,
  TSink extends RouteOpsSignalsSinkLike = RouteOpsSignalsSinkLike,
> extends Pick<
    SpaBootPipelineOptions<TEnv, undefined, MediaAppBootServices<TView, TSink>, MediaAppBootMounted<TCtx, TView>>,
    'env' | 'start' | 'dispose' | 'onPhase' | 'pageHideTarget' | 'now'
  > {
  readonly appName: string;
  readonly routes: ReadonlyArray<BoundRoute<TCtx, TView>>;
  readonly navItems?: MountOpenClientShellOptions<TCtx, TView>['navItems'];
  readonly registerShellComponents?: () => Promise<unknown>;
  readonly initTheme?: () => void;
  readonly getShellElements: (env: TEnv | undefined) => MediaBootShellElements;
  readonly getInitialTargetId?: (env: TEnv | undefined) => string;
  readonly getTargetDocument?: (env: TEnv | undefined) => EventTarget | null;
  readonly createTelemetry?: (ctx: { readonly appName: string; readonly targetId: string }) => MediaAppTelemetryPlugin<TSink>;
  readonly onDisplaySync?: MountOpenClientShellOptions<TCtx, TView>['onDisplaySync'];
  readonly onLeaveView?: ((previousView: TView, nextView: TView, env: TEnv | undefined) => void) | undefined;
  readonly onUtilityState?: ((opts: ShellUtilityStateInput<TView>, env: TEnv | undefined) => ShellUtilityStateResult | void) | undefined;
  readonly chunkRecovery?: ChunkRecoveryOptions | undefined;
  readonly onPreloadView?: (
    view: TView,
    ctx: BootMountContext<TEnv, undefined, MediaAppBootServices<TView, TSink>, MediaAppBootMounted<TCtx, TView>>,
  ) => Promise<unknown> | void;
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

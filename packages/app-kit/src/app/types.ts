import type { BootMountContext, SpaBootPipelineOptions } from '@build-once-spa/app-boot';
import type { ClientRouter } from '@build-once-spa/client-router';
import type { ClientState, EventBus, ReactiveStore } from '@openwebclient/core';
import type { SideNavProfileMode } from '@openwebclient/data-types/account';
import type { DeviceContext } from '@openwebclient/platform';
import type { InputManager } from '@openwebclient/platform/input';
import type { SpatialDomNavigator } from '@openwebclient/platform/spatialDomNavigator';
import type { SbcSideNav } from '@openwebclient/ui-kit';
import type { ComponentGroupLoader } from '@openwebclient/ui-kit/lazy-registry';
import type { ResolvedDisplayLayout, ShellContainerElementLike } from '@openwebclient/ui-chrome';
import type { AppNavItem, AppViewId, BoundRoute, ComponentGroupId } from '../routing/index.ts';
import type { RouteOpsSignalsSinkLike, ShellDisplayBridge, ShellKeyHandlerDeps } from '../shell/index.ts';
import type { ChunkRecoveryOptions } from './routeChunkRecovery.ts';

/** Minimal `<sbc-side-nav>` contract synchronized by `mountOpenClientShell`. */
export type ShellSideNavLike = Pick<
  SbcSideNav,
  'layout' | 'collapsible' | 'items' | 'activePath' | 'utilityState' | 'profile' | 'menuOpen' | 'closeMenu'
> & Partial<Pick<HTMLElement, 'setAttribute' | 'addEventListener' | 'shadowRoot'>>;

/** Minimal `<sbc-layout-inspector>` contract for utility state reflection. */
export interface ShellLayoutInspectorLike { open: boolean; }

/** Input passed to `onUtilityState` when synchronizing `<sbc-side-nav>`. */
export interface ShellUtilityStateInput { readonly view: AppViewId; readonly route: string; readonly isLivePlayback: boolean; }

/** Utility state returned by `onUtilityState`. */
export interface ShellUtilityStateResult {
  readonly inspectorOpen?: boolean;
  readonly devToolsOpen?: boolean;
  readonly profileName?: string;
  readonly profileMode?: SideNavProfileMode;
  readonly themeMode?: 'light' | 'dark';
}

/** Options for `mountOpenClientShell`. */
export interface MountOpenClientShellOptions<TCtx = unknown, TView extends AppViewId = AppViewId> {
  readonly viewHostEl?: HTMLElement | null;
  readonly viewHostId?: string;
  readonly mainEl?: HTMLElement | null;
  readonly shellEl?: (ShellContainerElementLike & HTMLElement) | null;
  readonly navEl?: ShellSideNavLike | null;
  readonly navItems?: ReadonlyArray<AppNavItem>;
  readonly routes: ReadonlyArray<BoundRoute<TCtx, TView>>;
  readonly getDeviceContext?: () => DeviceContext;
  readonly onDisplaySync?: (layout: ResolvedDisplayLayout) => void;
  readonly opsSignals?: RouteOpsSignalsSinkLike;
  readonly getMountedCount?: () => number;
  readonly getReclaimedCount?: () => number;
  readonly onLeaveView?: (previousView: AppViewId, nextView: AppViewId) => void;
  readonly onUtilityState?: (opts: ShellUtilityStateInput) => ShellUtilityStateResult | void;
  readonly chunkRecovery?: ChunkRecoveryOptions;
}

/** Input passed to `MountedOpenClientShell.renderRoute`. */
export interface ShellRouteRenderInput<TCtx = unknown, TView extends string = AppViewId> {
  readonly view: TView;
  readonly route: string;
  readonly ctx: TCtx;
  readonly isLivePlayback?: boolean;
}

/** Handle returned by `mountOpenClientShell`. */
export interface MountedOpenClientShell<TCtx = unknown, TView extends string = AppViewId> {
  readonly viewHostEl: HTMLElement | null;
  readonly displayBridge: ShellDisplayBridge | null;
  renderRoute(input: ShellRouteRenderInput<TCtx, TView>): Promise<void>;
  getActiveView(): AppViewId | null;
  unmount(): void;
}

/** Options for `createStandardShellEventBinder`. */
export interface StandardShellEventBinderOptions {
  readonly rootContainer: EventTarget;
  readonly router: { navigate(path: string): unknown; getCurrent(): { readonly path: string } };
  readonly keyHandlerDeps?: ShellKeyHandlerDeps;
  readonly onUtilityAction?: (action: string) => void;
  readonly onPageHide?: () => void;
  readonly windowTarget?: EventTarget | null;
  readonly renderView?: () => void;
}

/** Component group loader map accepted by `createStandardComponentRegistry`. */
export type StandardComponentGroupLoaders = Readonly<Record<ComponentGroupId, ComponentGroupLoader>>;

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
  readonly getTargetDocument?: (env: TEnv | undefined) => Document | null;
  readonly createTelemetry?: (ctx: { readonly appName: string; readonly targetId: string }) => MediaAppTelemetryPlugin<TSink>;
  readonly onDisplaySync?: MountOpenClientShellOptions<TCtx, TView>['onDisplaySync'];
  readonly onLeaveView?: (previousView: AppViewId, nextView: AppViewId, env: TEnv | undefined) => void;
  readonly onUtilityState?: (opts: ShellUtilityStateInput, env: TEnv | undefined) => ShellUtilityStateResult | void;
  readonly onPreloadView?: (
    view: TView,
    ctx: BootMountContext<TEnv, undefined, MediaAppBootServices<TView, TSink>, MediaAppBootMounted<TCtx, TView>>,
  ) => Promise<unknown> | void;
}

/** DOM-free core media services created during the `services` phase of `createMediaAppBoot`. */
export interface MediaAppBootServices<
  TView extends string = AppViewId,
  TSink extends RouteOpsSignalsSinkLike = RouteOpsSignalsSinkLike,
> {
  readonly eventBus: EventBus;
  readonly store: ReactiveStore<ClientState>;
  readonly router: ClientRouter<TView>;
  readonly opsSignals: TSink | null;
  readonly getDeviceContext: () => DeviceContext;
  readonly getInputManager: () => InputManager;
  readonly switchDeviceTarget: (targetId: string) => DeviceContext;
}

/** Mounted shell and spatial navigator state returned during the `mount` phase of `createMediaAppBoot`. */
export interface MediaAppBootMounted<TCtx = unknown, TView extends string = AppViewId> {
  readonly shell: MountedOpenClientShell<TCtx, TView>;
  readonly spatialNav: SpatialDomNavigator | null;
}

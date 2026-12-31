import type { BootMountContext } from '@build-once-spa/app-boot';
import type { ClientRouter } from '@build-once-spa/client-router';
import type { ClientState, EventBus, ReactiveStore } from '@openwebclient/core';
import type { SideNavProfileMode } from '@openwebclient/data-types/account';
import type { DeviceContext } from '@openwebclient/platform';
import type { InputManager } from '@openwebclient/platform/input';
import type { SpatialDomNavigator } from '@openwebclient/platform/spatialDomNavigator';
import type { SbcSideNav } from '@openwebclient/ui-kit';
import type { ComponentGroupLoader } from '@openwebclient/ui-kit/lazy-registry';
import type { ResolvedDisplayLayout, ShellContainerElementLike } from '@openwebclient/ui-chrome';
import type { AppNavItem, AppRouteMeta, AppViewId, ComponentGroupId, TieredViewRegistry } from '../routing/index.ts';
import type { AppOpsSignalsHandle } from '../shell/opsSignalsClient.ts';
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
export interface ShellUtilityStateResult { readonly inspectorOpen?: boolean; readonly devToolsOpen?: boolean; readonly profileName?: string; readonly profileMode?: SideNavProfileMode; readonly themeMode?: 'light' | 'dark'; }

/** Options for `mountOpenClientShell`. */
export interface MountOpenClientShellOptions<TCtx = unknown, TView extends AppViewId = AppViewId> {
  readonly viewHostEl?: HTMLElement | null;
  readonly viewHostId?: string;
  readonly mainEl?: HTMLElement | null;
  readonly shellEl?: (ShellContainerElementLike & HTMLElement) | null;
  readonly navEl?: ShellSideNavLike | null;
  readonly navItems?: ReadonlyArray<AppNavItem>;
  readonly routes?: ReadonlyArray<AppRouteMeta<TView>>;
  readonly viewRegistry: TieredViewRegistry<TCtx, TView>;
  readonly ensureComponentsForView?: (view: AppViewId) => Promise<unknown>;
  readonly areComponentsLoadedForView?: (view: AppViewId) => boolean;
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

/** Options for `createOpenClientApp`. */
export interface OpenClientAppOptions<TCtx = unknown, TView extends AppViewId = AppViewId>
  extends MountOpenClientShellOptions<TCtx, TView> {
  readonly router: ClientRouter;
  readonly createViewContext: (route: { readonly view: TView; readonly path: string; readonly params: Readonly<Record<string, string>> }) => TCtx;
  readonly resolveView?: (path: string) => TView;
  readonly isLivePlayback?: () => boolean;
  readonly eventBinder?: Omit<StandardShellEventBinderOptions, 'router'>;
  readonly onRouteChange?: (view: TView, path: string) => void | Promise<void>;
}

/** Running OpenClient application handle returned by `createOpenClientApp`. */
export interface OpenClientAppHandle<TCtx = unknown, TView extends string = AppViewId> {
  readonly shell: MountedOpenClientShell<TCtx, TView>;
  readonly router: ClientRouter;
  start(): Promise<void>;
  dispose(): void;
}

/** Component group loader map accepted by `createStandardComponentRegistry`. */
export type StandardComponentGroupLoaders = Readonly<Record<ComponentGroupId, ComponentGroupLoader>>;

/** Shell DOM elements resolved during the `env` phase for `createMediaBootPreset`. */
export interface MediaBootShellElements {
  readonly viewHostEl?: HTMLElement | null;
  readonly mainEl?: HTMLElement | null;
  readonly shellEl?: MountOpenClientShellOptions['shellEl'];
  readonly navEl?: MountOpenClientShellOptions['navEl'];
}

/** Configuration options for `createMediaBootPreset`. */
export interface MediaBootPresetOptions<TEnv = undefined, TCtx = unknown, TView extends AppViewId = AppViewId> {
  readonly appName: string;
  readonly routes: ReadonlyArray<AppRouteMeta<TView>>;
  readonly navItems: MountOpenClientShellOptions<TCtx, TView>['navItems'];
  readonly viewRegistry: MountOpenClientShellOptions<TCtx, TView>['viewRegistry'];
  readonly registerShellComponents?: () => Promise<unknown>;
  readonly initTheme?: () => void;
  readonly getShellElements: (env: TEnv | undefined) => MediaBootShellElements;
  readonly getInitialTargetId?: (env: TEnv | undefined) => string;
  readonly getTargetDocument?: (env: TEnv | undefined) => Document | null;
  readonly ensureComponentsForView?: (view: AppViewId) => Promise<unknown>;
  readonly areComponentsLoadedForView?: (view: AppViewId) => boolean;
  readonly resolveView?: (path: string) => TView;
  readonly onDisplaySync?: MountOpenClientShellOptions<TCtx, TView>['onDisplaySync'];
  readonly onLeaveView?: (previousView: AppViewId, nextView: AppViewId, env: TEnv | undefined) => void;
  readonly onUtilityState?: (opts: ShellUtilityStateInput, env: TEnv | undefined) => ShellUtilityStateResult | void;
  readonly onPreloadView?: (
    view: TView,
    ctx: BootMountContext<TEnv, undefined, MediaBootPresetServices<TView>, MediaBootPresetMounted<TCtx, TView>>,
  ) => Promise<unknown> | void;
}

/** Tier 2 core media services created by `createMediaBootPreset`. */
export interface MediaBootPresetServices<TView extends string = AppViewId> {
  readonly eventBus: EventBus;
  readonly store: ReactiveStore<ClientState>;
  readonly router: ClientRouter<TView>;
  readonly spatialNav: SpatialDomNavigator | null;
  readonly opsSignals: AppOpsSignalsHandle['opsSignals'];
  readonly getDeviceContext: () => DeviceContext;
  readonly getInputManager: () => InputManager;
  readonly switchDeviceTarget: (targetId: string) => DeviceContext;
}

/** Tier 2 mounted shell state returned by `createMediaBootPreset`. */
export interface MediaBootPresetMounted<TCtx = unknown, TView extends string = AppViewId> {
  readonly shell: MountedOpenClientShell<TCtx, TView>;
}

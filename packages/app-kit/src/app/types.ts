import type { ClientRouter } from '@build-once-spa/client-router';
import type { DeviceContext } from '@openwebclient/platform';
import type { ResolvedDisplayLayout, ShellContainerElementLike } from '@openwebclient/ui-chrome';
import type { SbcSideNav } from '@openwebclient/ui-kit';
import type {
  AppNavItem,
  AppRouteMeta,
  AppViewId,
  ComponentGroupId,
  TieredViewRegistry,
} from '../routing/index.ts';
import type {
  RouteOpsSignalsSinkLike,
  ShellDisplayBridge,
  ShellKeyHandlerDeps,
} from '../shell/index.ts';

import type { ComponentGroupLoader } from '@openwebclient/ui-kit/lazy-registry';

/** Minimal `<sbc-side-nav>` contract synchronized by `mountOpenClientShell`. */
export type ShellSideNavLike = Pick<
  SbcSideNav,
  'layout' | 'collapsible' | 'items' | 'activePath' | 'utilityState' | 'profile' | 'menuOpen' | 'closeMenu'
> &
  Partial<Pick<HTMLElement, 'setAttribute'>>;

/** Minimal `<sbc-layout-inspector>` contract for utility state reflection. */
export interface ShellLayoutInspectorLike {
  open: boolean;
}

/** Options for `mountOpenClientShell`. */
export interface MountOpenClientShellOptions<TCtx = unknown> {
  readonly viewHostEl?: HTMLElement | null;
  readonly viewHostId?: string;
  readonly mainEl?: HTMLElement | null;
  readonly shellEl?: (ShellContainerElementLike & HTMLElement) | null;
  readonly navEl?: ShellSideNavLike | null;
  readonly navItems?: ReadonlyArray<AppNavItem>;
  readonly routes?: ReadonlyArray<AppRouteMeta>;
  readonly viewRegistry: TieredViewRegistry<TCtx>;
  readonly ensureComponentsForView?: (view: AppViewId) => Promise<unknown>;
  readonly areComponentsLoadedForView?: (view: AppViewId) => boolean;
  readonly getDeviceContext?: () => DeviceContext;
  readonly onDisplaySync?: (layout: ResolvedDisplayLayout) => void;
  readonly opsSignals?: RouteOpsSignalsSinkLike;
  readonly getMountedCount?: () => number;
  readonly getReclaimedCount?: () => number;
  readonly onLeaveView?: (previousView: AppViewId, nextView: AppViewId) => void;
  readonly onUtilityState?: (opts: {
    readonly view: AppViewId;
    readonly route: string;
    readonly isLivePlayback: boolean;
  }) => {
    readonly inspectorOpen?: boolean;
    readonly devToolsOpen?: boolean;
    readonly profileName?: string;
    readonly themeMode?: 'light' | 'dark';
  } | void;
}

/** Input passed to `MountedOpenClientShell.renderRoute`. */
export interface ShellRouteRenderInput<TCtx = unknown> {
  readonly view: AppViewId;
  readonly route: string;
  readonly ctx: TCtx;
  readonly isLivePlayback?: boolean;
}

/** Handle returned by `mountOpenClientShell`. */
export interface MountedOpenClientShell<TCtx = unknown> {
  readonly viewHostEl: HTMLElement | null;
  readonly displayBridge: ShellDisplayBridge | null;
  renderRoute(input: ShellRouteRenderInput<TCtx>): Promise<void>;
  getActiveView(): AppViewId | null;
  unmount(): void;
}

/** Options for `createStandardShellEventBinder`. */
export interface StandardShellEventBinderOptions {
  readonly rootContainer: EventTarget;
  readonly router: {
    navigate(path: string): unknown;
    getCurrent(): { readonly path: string };
  };
  readonly keyHandlerDeps?: ShellKeyHandlerDeps;
  readonly onUtilityAction?: (action: string) => void;
  readonly onPageHide?: () => void;
  readonly windowTarget?: EventTarget | null;
  readonly renderView?: () => void;
}

/** Options for `createOpenClientApp`. */
export interface OpenClientAppOptions<TCtx = unknown> extends MountOpenClientShellOptions<TCtx> {
  readonly router: ClientRouter;
  readonly createViewContext: (route: {
    readonly view: AppViewId;
    readonly path: string;
    readonly params: Readonly<Record<string, string>>;
  }) => TCtx;
  readonly resolveView?: (path: string) => AppViewId;
  readonly isLivePlayback?: () => boolean;
  readonly eventBinder?: Omit<StandardShellEventBinderOptions, 'router'>;
  readonly onRouteChange?: (view: AppViewId, path: string) => void | Promise<void>;
}

/** Running OpenClient application handle returned by `createOpenClientApp`. */
export interface OpenClientAppHandle<TCtx = unknown> {
  readonly shell: MountedOpenClientShell<TCtx>;
  readonly router: ClientRouter;
  start(): Promise<void>;
  dispose(): void;
}

/** Component group loader map accepted by `createStandardComponentRegistry`. */
export type StandardComponentGroupLoaders = Readonly<Record<ComponentGroupId, ComponentGroupLoader>>;

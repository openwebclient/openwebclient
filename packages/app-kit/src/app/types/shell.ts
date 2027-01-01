import type { SideNavProfileMode } from '@openwebclient/data-types/account';
import type { DeviceContext } from '@openwebclient/platform';
import type { SbcSideNav } from '@openwebclient/ui-kit';
import type { ComponentGroupLoader } from '@openwebclient/ui-kit/lazy-registry';
import type { ResolvedDisplayLayout, ShellContainerElementLike } from '@openwebclient/ui-chrome';
import type { AppNavItem, AppViewId, BoundRoute, ComponentGroupId } from '../../routing/index.ts';
import type { RouteOpsSignalsSinkLike, ShellDisplayBridge, ShellKeyHandlerDeps } from '../../shell/index.ts';
import type { ChunkRecoveryOptions } from '../routeChunkRecovery.ts';

/** Minimal `<sbc-side-nav>` contract synchronized by `mountOpenClientShell`. */
export type ShellSideNavLike = Pick<
  SbcSideNav,
  'layout' | 'collapsible' | 'items' | 'activePath' | 'utilityState' | 'profile' | 'menuOpen' | 'closeMenu'
> & Partial<Pick<HTMLElement, 'setAttribute' | 'addEventListener' | 'shadowRoot'>>;

/** Minimal `<sbc-layout-inspector>` contract for utility state reflection. */
export interface ShellLayoutInspectorLike { open: boolean; }

/** Input passed to `onUtilityState` when synchronizing `<sbc-side-nav>`. */
export interface ShellUtilityStateInput<TView extends AppViewId = AppViewId> {
  readonly view: TView;
  readonly route: string;
  readonly isLivePlayback: boolean;
}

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
  readonly viewHostEl?: HTMLElement | null | undefined;
  readonly viewHostId?: string | undefined;
  readonly mainEl?: HTMLElement | null | undefined;
  readonly shellEl?: (ShellContainerElementLike & HTMLElement) | null | undefined;
  readonly navEl?: ShellSideNavLike | null | undefined;
  readonly navItems?: ReadonlyArray<AppNavItem> | undefined;
  readonly routes: ReadonlyArray<BoundRoute<TCtx, TView>>;
  readonly getDeviceContext?: (() => DeviceContext) | undefined;
  readonly onDisplaySync?: ((layout: ResolvedDisplayLayout) => void) | undefined;
  readonly opsSignals?: RouteOpsSignalsSinkLike | undefined;
  readonly getMountedCount?: (() => number) | undefined;
  readonly getReclaimedCount?: (() => number) | undefined;
  readonly onLeaveView?: ((previousView: TView, nextView: TView) => void) | undefined;
  readonly onUtilityState?: ((opts: ShellUtilityStateInput<TView>) => ShellUtilityStateResult | void) | undefined;
  readonly chunkRecovery?: ChunkRecoveryOptions | undefined;
}

/** Input passed to `MountedOpenClientShell.renderRoute`. */
export interface ShellRouteRenderInput<TCtx = unknown, TView extends AppViewId = AppViewId> {
  readonly view: TView;
  readonly route: string;
  readonly ctx: TCtx;
  readonly isLivePlayback?: boolean;
}

/** Handle returned by `mountOpenClientShell`. */
export interface MountedOpenClientShell<TCtx = unknown, TView extends AppViewId = AppViewId> {
  readonly viewHostEl: HTMLElement | null;
  readonly displayBridge: ShellDisplayBridge | null;
  renderRoute(input: ShellRouteRenderInput<TCtx, TView>): Promise<void>;
  getActiveView(): TView | null;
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

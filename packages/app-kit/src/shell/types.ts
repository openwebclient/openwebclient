import type { DeviceContext } from '@openwebclient/platform';
import type {
  ContainerDisplayMatrixController,
  DevToolsLayoutControl,
  ResolvedDisplayLayout,
  ShellContainerElementLike,
} from '@openwebclient/ui-chrome';
import type { SbcSideNav } from '@openwebclient/ui-kit';

/** Structural host accepted by `createShellDisplayBridge`. */
export type ShellHostElementLike = ShellContainerElementLike & {
  readonly clientWidth?: number;
  readonly clientHeight?: number;
  getBoundingClientRect?: () => { readonly width: number; readonly height: number };
};

/** High-level responsive shell layout bridge managing container observation, nav chrome, and DevTools controls. */
export interface ShellDisplayBridge {
  readonly controller: ContainerDisplayMatrixController;
  applyCurrent(): ResolvedDisplayLayout;
  getLayoutControl(): DevToolsLayoutControl;
  toggleStrict(enabled: boolean): void;
  selectMode(mode: string): void;
  selectScale(scale01: number): void;
  setDeviceContext(device: DeviceContext): void;
  disconnect(): void;
}

/** Options configuring `createShellDisplayBridge`. */
export interface ShellDisplayBridgeOptions {
  readonly shellEl: ShellHostElementLike | null;
  readonly navEl: (Pick<SbcSideNav, 'layout' | 'collapsible'> & Partial<Pick<HTMLElement, 'setAttribute'>>) | null;
  readonly getDeviceContext: () => DeviceContext;
  readonly onSync: () => void;
  readonly querySearch?: string | undefined;
}

/** High-level action produced by TV back-key interception on root vs nested routes. */
export type TvBackAction = 'close-modal' | 'navigate-back' | 'open-exit-dialog' | 'cancel-exit-dialog';

/** Exit dispatch target used when confirming application exit on Smart TV platforms. */
export type TvExitDispatchTarget = 'custom' | 'tizen' | 'webos' | 'none';

/** Structured back-key decision returned by `createTvExitConfirmationGuard.handleBack`. */
export interface TvBackActionResult {
  readonly action: TvBackAction;
  readonly exitDialogOpen: boolean;
}

/** Structural subset of Tizen/webOS global OEM APIs inspected cleanly without unsafe casts. */
export interface TvRuntimeGlobalLike {
  readonly tizen?: {
    readonly application?: {
      readonly getCurrentApplication?: () => { readonly exit?: () => void } | undefined;
    };
  };
  readonly webOS?: { readonly platformBack?: () => void };
}

/** Options configuring `createTvExitConfirmationGuard`. */
export interface TvExitConfirmationGuardOptions {
  readonly rootRoute?: string | undefined;
  readonly exitApp?: (() => void) | undefined;
  readonly onRestoreFocus?: (() => void) | undefined;
  readonly runtimeGlobal?: TvRuntimeGlobalLike | undefined;
}

/** Stateful TV root-back exit confirmation guard handle. */
export interface TvExitConfirmationGuard {
  handleBack(currentRoute: string, hasOpenModal?: boolean): TvBackActionResult;
  confirmExit(): TvExitDispatchTarget;
  cancelExit(): void;
  isExitDialogOpen(): boolean;
}

/** Minimal DOM EventTarget subset observed by `bindAppVisibilityLifecycle`. */
export interface VisibilityDocumentTargetLike {
  readonly visibilityState?: string;
  readonly hidden?: boolean;
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
}

/** Minimal Window EventTarget subset observed by `bindAppVisibilityLifecycle`. */
export interface VisibilityWindowTargetLike {
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
}

/** Options configuring `bindAppVisibilityLifecycle`. */
export interface AppVisibilityLifecycleOptions {
  readonly onSuspend: () => void;
  readonly onResume: () => void;
  readonly documentTarget?: VisibilityDocumentTargetLike | null | undefined;
  readonly windowTarget?: VisibilityWindowTargetLike | null | undefined;
}

/** Lifecycle subscription handle returned by `bindAppVisibilityLifecycle`. */
export interface AppVisibilityLifecycleHandle {
  destroy(): void;
  isSuspended(): boolean;
}

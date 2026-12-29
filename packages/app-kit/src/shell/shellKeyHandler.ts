import { isEditableEventTarget, isNativeArrowControl } from '@openwebclient/ui-kit/dom-utils';

/** Minimal input manager contract consumed by `createShellKeyHandler`. */
export interface ShellKeyInputManagerLike {
  handleKeyEvent(e: KeyboardEvent): { readonly action?: string } | null | undefined;
}

/** Minimal spatial DOM navigator contract consumed by `createShellKeyHandler`. */
export interface ShellSpatialNavigatorLike {
  move(direction: 'up' | 'down' | 'left' | 'right'): unknown;
}

/** Minimal router contract consumed by `createShellKeyHandler`. */
export interface ShellKeyRouterLike {
  getCurrent(): { readonly path: string };
  navigate(path: string): unknown;
}

/** Dependencies injected into `handleShellKeyDown` and `createShellKeyHandler`. */
export interface ShellKeyHandlerDeps {
  readonly getInputManager: () => ShellKeyInputManagerLike;
  readonly spatialNav: ShellSpatialNavigatorLike;
  readonly router: ShellKeyRouterLike;
  readonly devTools: { toggle(): void; isOpen(): boolean; close(): void };
  readonly getLayoutInspectorEl?: () => { open: boolean } | null | undefined;
  readonly getNavEl?: () => { menuOpen: boolean; closeMenu(): void } | null | undefined;
  readonly getSearchViewEl?: () => { focusInput?(): void } | null | undefined;
}

/** Handles global LRUD arrow navigation, `/` search jump, DevTools (`Shift+D`/`F2`), and Escape/Back closing. */
export const handleShellKeyDown = (e: KeyboardEvent, deps: ShellKeyHandlerDeps): void => {
  if (e.defaultPrevented) return;
  if (isEditableEventTarget(e) || isNativeArrowControl(e)) return;

  if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
    e.preventDefault();
    if (deps.router.getCurrent().path !== '/search') deps.router.navigate('/search');
    queueMicrotask(() => deps.getSearchViewEl?.()?.focusInput?.());
    return;
  }

  const inspector = deps.getLayoutInspectorEl?.();
  if (e.key === 'F2' || (e.shiftKey && e.key.toLowerCase() === 'd')) {
    e.preventDefault();
    if (inspector?.open) inspector.open = false;
    deps.devTools.toggle();
    return;
  }

  if (e.key === 'Escape') {
    if (inspector?.open) { e.preventDefault(); inspector.open = false; return; }
    const navEl = deps.getNavEl?.();
    if (navEl?.menuOpen) { e.preventDefault(); navEl.closeMenu(); return; }
    if (deps.devTools.isOpen()) { e.preventDefault(); deps.devTools.close(); return; }
  }

  const action = deps.getInputManager().handleKeyEvent(e)?.action;
  if (!action) return;

  if (action === 'up' || action === 'down' || action === 'left' || action === 'right') {
    e.preventDefault();
    deps.spatialNav.move(action);
  } else if (action === 'back') {
    if (deps.devTools.isOpen()) deps.devTools.close();
    else if (deps.router.getCurrent().path !== '/') deps.router.navigate('/');
  }
};

/** Creates a reusable `keydown` handler bound to the provided shell dependencies. */
export const createShellKeyHandler = (deps: ShellKeyHandlerDeps): ((e: KeyboardEvent) => void) =>
  (e: KeyboardEvent) => handleShellKeyDown(e, deps);

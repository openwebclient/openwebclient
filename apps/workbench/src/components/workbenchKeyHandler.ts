import type { ClientRouter } from '@build-once-spa/client-router';
import type { InputManager, SpatialDomNavigator } from '@openwebclient/platform';
import { isEditableEventTarget, isNativeArrowControl } from '@openwebclient/ui-kit/dom-utils';

/** Handles global LRUD arrow navigation, `/` search jump, DevTools (`Shift+D`/`F2`), and Escape/Back closing. */
export const handleWorkbenchKeyDown = (
  e: KeyboardEvent,
  deps: {
    getInputManager: () => InputManager;
    spatialNav: SpatialDomNavigator;
    router: ClientRouter;
    devTools: { toggle(): void; isOpen(): boolean; close(): void };
    layoutInspectorEl?: { open: boolean } | null;
    navEl?: { menuOpen: boolean; closeMenu(): void } | null;
    searchViewEl?: { focusInput?(): void } | null;
  },
): void => {
  if (e.defaultPrevented) return;

  const isTyping = isEditableEventTarget(e);
  if (isTyping || isNativeArrowControl(e)) return;

  if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
    e.preventDefault();
    if (deps.router.getCurrent().path !== '/search') deps.router.navigate('/search');
    queueMicrotask(() => deps.searchViewEl?.focusInput?.());
    return;
  }

  if (e.key === 'F2' || (e.shiftKey && e.key.toLowerCase() === 'd')) {
    e.preventDefault();
    if (deps.layoutInspectorEl?.open) deps.layoutInspectorEl.open = false;
    deps.devTools.toggle();
    return;
  }

  if (e.key === 'Escape' && deps.layoutInspectorEl?.open) {
    e.preventDefault();
    deps.layoutInspectorEl.open = false;
    return;
  }

  if (e.key === 'Escape' && deps.navEl?.menuOpen) {
    e.preventDefault();
    deps.navEl.closeMenu();
    return;
  }

  if (e.key === 'Escape' && deps.devTools.isOpen()) {
    e.preventDefault();
    deps.devTools.close();
    return;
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

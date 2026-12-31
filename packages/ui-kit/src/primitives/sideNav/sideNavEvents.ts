import { asInteractiveElement, bindRovingFocusRow, emitComponentEvent, isKeyboardEventLike } from '#domUtils';

/** Callbacks supplied by `<sbc-side-nav>` to `bindSideNavDomEvents`. */
export interface SideNavEventCallbacks {
  readonly host: EventTarget;
  readonly layout: string;
  readonly isMenuOpen: () => boolean;
  readonly isDropdownOpen: () => boolean;
  readonly onToggleMenu: () => void;
  readonly onCloseMenu: () => void;
  readonly onCloseUserMenu: () => void;
  readonly onToggleMore: () => void;
  readonly onToggleUtility: () => void;
  readonly onCloseDropdowns: () => void;
}

/** Binds roving focus and click/keyboard handlers inside `<sbc-side-nav>` shadow DOM. */
export const bindSideNavDomEvents = (root: ShadowRoot, cb: SideNavEventCallbacks): () => void => {
  const navLinks = asInteractiveElement(root.querySelector('.nav-links'));
  const rovingCleanup = bindRovingFocusRow(navLinks, 'button[data-path]', {
    orientation: cb.layout === 'top-bar' || cb.layout === 'bottom-bar' ? 'horizontal' : 'vertical',
  });

  root.querySelector('[data-nav-toggle]')?.addEventListener('click', () => cb.onToggleMenu());
  root.querySelector('[data-nav-close]')?.addEventListener('click', () => cb.onCloseMenu());
  root.querySelector('[data-nav-backdrop]')?.addEventListener('click', () => cb.onCloseMenu());
  root.querySelector('[data-more-toggle]')?.addEventListener('click', () => cb.onToggleMore());

  root.querySelectorAll('[data-brand-home]').forEach((btn) => {
    btn.addEventListener('click', (ev: Event) => {
      ev.preventDefault?.();
      if (cb.isMenuOpen()) cb.onCloseUserMenu();
      cb.onCloseDropdowns();
      const href = btn.getAttribute('data-brand-href');
      emitComponentEvent(cb.host, 'sbc-navigate', { path: href || '/' });
    });
  });

  root.querySelectorAll('[data-utility-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => cb.onToggleUtility());
  });

  root.querySelectorAll('[data-utility-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.getAttribute('data-utility-action');
      cb.onCloseDropdowns();
      if (action) emitComponentEvent(cb.host, 'sbc-nav-utility', { action });
    });
  });

  root.querySelectorAll('[data-profile-path]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const path = btn.getAttribute('data-profile-path');
      const mode = btn.getAttribute('data-profile-mode');
      cb.onCloseDropdowns();
      if (mode === 'menu') {
        emitComponentEvent(cb.host, 'sbc-profile-menu-toggle', { path });
        return;
      }
      if (path) emitComponentEvent(cb.host, 'sbc-navigate', { path });
    });
  });

  const onEscape = (ev: Event): void => {
    if (isKeyboardEventLike(ev) && ev.key === 'Escape' && cb.isDropdownOpen()) {
      ev.preventDefault?.();
      cb.onCloseDropdowns();
    }
  };
  navLinks?.addEventListener('keydown', onEscape);
  root.addEventListener?.('keydown', onEscape);

  root.querySelectorAll('button[data-path]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (cb.isMenuOpen()) cb.onCloseUserMenu();
      if (cb.isDropdownOpen()) cb.onCloseDropdowns();
      emitComponentEvent(cb.host, 'sbc-navigate', { path: btn.getAttribute('data-path') });
    });
  });

  return rovingCleanup;
};

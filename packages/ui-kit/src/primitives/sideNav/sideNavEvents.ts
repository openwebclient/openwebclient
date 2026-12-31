import { SIDE_NAV_PROFILE_MODE, createEnumGuard, freezeEnumValues } from '@openwebclient/data-types/account';
import { KEYBOARD_KEY, UI_KIT_EVENTS } from '../../uiKitConstants.ts';
import { asInteractiveElement, bindRovingFocusRow, emitComponentEvent, isKeyboardEventLike } from '#domUtils';

/** Canonical adaptive navigation layout modes for `<sbc-side-nav>`. */
export const SIDE_NAV_LAYOUT = /*#__PURE__*/ Object.freeze({
  TOP_BAR: 'top-bar',
  RAIL: 'rail',
  DRAWER: 'drawer',
  BOTTOM_BAR: 'bottom-bar',
  SIDEBAR: 'sidebar',
} as const);

/** Adaptive navigation layout mode for desktop web, 10-foot TV, mobile bottom bar/drawer, and classic sidebar shells. */
export type SideNavLayout = (typeof SIDE_NAV_LAYOUT)[keyof typeof SIDE_NAV_LAYOUT];

/** Runtime type guard verifying whether a value is a canonical `SideNavLayout`. */
export const isSideNavLayout = createEnumGuard(freezeEnumValues(SIDE_NAV_LAYOUT));

/** Canonical frozen event names emitted by `<sbc-side-nav>`. */
export const SIDE_NAV_EVENT = /*#__PURE__*/ Object.freeze({
  NAVIGATE: UI_KIT_EVENTS.NAVIGATE,
  NAV_UTILITY: UI_KIT_EVENTS.NAV_UTILITY,
  PROFILE_MENU_TOGGLE: UI_KIT_EVENTS.PROFILE_MENU_TOGGLE,
} as const);

/** Union of canonical `<sbc-side-nav>` event names. */
export type SideNavEventName = (typeof SIDE_NAV_EVENT)[keyof typeof SIDE_NAV_EVENT];

/** Ordered canonical `<sbc-side-nav>` event names for runtime guards and validation. */
export const SIDE_NAV_EVENT_NAMES: readonly SideNavEventName[] = freezeEnumValues(SIDE_NAV_EVENT);

/** Runtime type guard checking whether an unknown value is a canonical `SideNavEventName`. */
export const isSideNavEventName = createEnumGuard(SIDE_NAV_EVENT_NAMES);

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
      emitComponentEvent(cb.host, SIDE_NAV_EVENT.NAVIGATE, { path: href || '/' });
    });
  });

  root.querySelectorAll('[data-utility-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => cb.onToggleUtility());
  });

  root.querySelectorAll('[data-utility-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.getAttribute('data-utility-action');
      cb.onCloseDropdowns();
      if (action) emitComponentEvent(cb.host, SIDE_NAV_EVENT.NAV_UTILITY, { action });
    });
  });

  root.querySelectorAll('[data-profile-path]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const path = btn.getAttribute('data-profile-path');
      const mode = btn.getAttribute('data-profile-mode');
      cb.onCloseDropdowns();
      if (mode === SIDE_NAV_PROFILE_MODE.MENU) {
        emitComponentEvent(cb.host, SIDE_NAV_EVENT.PROFILE_MENU_TOGGLE, { path });
        return;
      }
      if (path) emitComponentEvent(cb.host, SIDE_NAV_EVENT.NAVIGATE, { path });
    });
  });

  const onEscape = (ev: Event): void => {
    if (isKeyboardEventLike(ev) && ev.key === KEYBOARD_KEY.ESCAPE && cb.isDropdownOpen()) {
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
      emitComponentEvent(cb.host, SIDE_NAV_EVENT.NAVIGATE, { path: btn.getAttribute('data-path') });
    });
  });

  return rovingCleanup;
};

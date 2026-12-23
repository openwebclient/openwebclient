import { BaseElement, bindRovingFocusRow, emitComponentEvent, ensureShadowRoot } from '../domUtils.ts';
import { getActiveTheme, subscribeTheme } from '../theme/index.ts';
import {
  DEFAULT_NAV_ITEMS,
  renderSideNavMarkup,
  type SideNavItem,
  type SideNavProfileConfig,
  type SideNavUtilityState,
} from './sideNavIcons.ts';
import {
  areNavItemsEqual,
  areProfilesEqual,
  areUtilityStatesEqual,
  patchSideNavActivePath,
} from './sideNavPatch.ts';
import { SIDE_NAV_STYLES } from './sideNavStyles.ts';

export type { SideNavItem, SideNavProfileConfig, SideNavUtilityState } from './sideNavIcons.ts';

/** Adaptive navigation layout mode for desktop web, 10-foot TV, mobile bottom bar/drawer, and classic sidebar shells. */
export type SideNavLayout = 'top-bar' | 'rail' | 'drawer' | 'bottom-bar' | 'sidebar';

const TOP_BAR_PRIMARY_LIMIT = 5;

export class SbcSideNav extends BaseElement {
  static get observedAttributes(): string[] { return ['layout']; }

  private _items: ReadonlyArray<SideNavItem> | null = null;
  private _activePath = '/';
  private _collapsible = false;
  private _menuOpen = false;
  private _layout: SideNavLayout = 'sidebar';
  private _moreOpen = false;
  private _utilityOpen = false;
  private _utilityState: SideNavUtilityState | null = null;
  private _profile: SideNavProfileConfig | null = null;
  private _rovingCleanup: (() => void) | null = null;

  attributeChangedCallback(name: string, _oldValue: string | null, newValue: string | null): void {
    if (name === 'layout' && newValue) this.layout = newValue as SideNavLayout;
  }

  set items(list: ReadonlyArray<SideNavItem> | null | undefined) {
    const next = Array.isArray(list) ? list : [];
    if (areNavItemsEqual(this._items, next)) return;
    this._items = next;
    this.render();
  }

  set activePath(path: string | null | undefined) {
    const next = path || '/';
    if (this._activePath === next) return;
    this._activePath = next;
    if (!patchSideNavActivePath(this.shadowRoot, this._items || DEFAULT_NAV_ITEMS, next, TOP_BAR_PRIMARY_LIMIT)) {
      this.render();
    }
  }

  set utilityState(val: SideNavUtilityState | null | undefined) {
    const next = val ?? null;
    if (areUtilityStatesEqual(this._utilityState, next)) return;
    this._utilityState = next;
    this.render();
  }

  set profile(val: SideNavProfileConfig | null | undefined) {
    const next = val ?? null;
    if (areProfilesEqual(this._profile, next)) return;
    this._profile = next;
    this.render();
  }

  get layout(): SideNavLayout { return this._layout; }

  set layout(value: SideNavLayout) {
    const next: SideNavLayout =
      value === 'top-bar' || value === 'rail' || value === 'drawer' || value === 'bottom-bar' ? value : 'sidebar';
    if (this._layout === next) return;

    this._layout = next;
    this._moreOpen = false;
    this._utilityOpen = false;
    this.setAttribute?.('layout', next);

    if (next !== 'drawer' && !this._collapsible && this._menuOpen) {
      this._menuOpen = false;
      this.toggleAttribute?.('menu-open', false);
    }
    this.render();
  }

  get collapsible(): boolean { return this._collapsible; }

  set collapsible(value: boolean) {
    const next = Boolean(value);
    if (this._collapsible === next) return;

    this._collapsible = next;
    this.toggleAttribute?.('collapsible', next);
    if (!next && this._menuOpen) {
      this._menuOpen = false;
      this.toggleAttribute?.('menu-open', false);
    }
    this.render();
  }

  get menuOpen(): boolean { return this._menuOpen; }

  set menuOpen(value: boolean) {
    const next = Boolean(value);
    if (this._menuOpen === next) return;

    this._menuOpen = next;
    this.toggleAttribute?.('menu-open', next);
    this.render();
  }

  openMenu(): void { this.setUserMenuOpen(true); }
  closeMenu(): void { this.setUserMenuOpen(false); }
  toggleMenu(): void { this.setUserMenuOpen(!this._menuOpen); }

  private setUserMenuOpen(next: boolean): void {
    if (this._menuOpen === next) return;

    this._menuOpen = next;
    this.toggleAttribute?.('menu-open', next);
    this.render();
    emitComponentEvent(this, 'sbc-nav-toggle', { open: next });
  }

  connectedCallback(): void {
    const attrLayout = this.getAttribute?.('layout');
    if (attrLayout === 'top-bar' || attrLayout === 'rail' || attrLayout === 'drawer' || attrLayout === 'bottom-bar') {
      this._layout = attrLayout;
    }

    this.registerCleanup(subscribeTheme(() => this.render()));
    this.render();
  }

  override disconnectedCallback(): void {
    this._rovingCleanup?.();
    this._rovingCleanup = null;
    super.disconnectedCallback();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    this._rovingCleanup?.();
    this._rovingCleanup = null;

    const items = this._items || DEFAULT_NAV_ITEMS;
    const active = this._activePath || '/';
    const activeItem = items.find((item) => item.path === active) ?? items[0];
    const useTopBarOverflow = this._layout === 'top-bar' && items.length > TOP_BAR_PRIMARY_LIMIT;

    root.innerHTML = renderSideNavMarkup({
      styles: SIDE_NAV_STYLES,
      brand: getActiveTheme().brand,
      activePath: active,
      activeLabel: activeItem?.label ?? 'Home',
      primaryItems: this._layout === 'bottom-bar' || useTopBarOverflow ? items.slice(0, TOP_BAR_PRIMARY_LIMIT) : items,
      overflowItems: useTopBarOverflow ? items.slice(TOP_BAR_PRIMARY_LIMIT) : [],
      menuOpen: this._menuOpen,
      moreOpen: this._moreOpen,
      utilityOpen: this._utilityOpen,
      utilityState: this._utilityState,
      profile: this._profile,
    });

    const navLinks = root.querySelector('.nav-links') as HTMLElement | null;
    this._rovingCleanup = bindRovingFocusRow(navLinks, 'button[data-path]', {
      orientation: this._layout === 'top-bar' || this._layout === 'bottom-bar' ? 'horizontal' : 'vertical',
    });

    root.querySelector('[data-nav-toggle]')?.addEventListener('click', () => this.toggleMenu());
    root.querySelector('[data-nav-close]')?.addEventListener('click', () => this.closeMenu());
    root.querySelector('[data-nav-backdrop]')?.addEventListener('click', () => this.closeMenu());
    root.querySelector('[data-more-toggle]')?.addEventListener('click', () => {
      this._moreOpen = !this._moreOpen;
      this._utilityOpen = false;
      this.render();
    });

    root.querySelectorAll('[data-brand-home]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this._menuOpen) this.setUserMenuOpen(false);
        this._moreOpen = false;
        this._utilityOpen = false;
        emitComponentEvent(this, 'sbc-navigate', { path: '/' });
      });
    });

    root.querySelectorAll('[data-utility-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._utilityOpen = !this._utilityOpen;
        this._moreOpen = false;
        this.render();
      });
    });

    root.querySelectorAll('[data-utility-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-utility-action');
        this._utilityOpen = false;
        this.render();
        if (action) emitComponentEvent(this, 'sbc-nav-utility', { action });
      });
    });

    root.querySelectorAll('[data-profile-path]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const path = btn.getAttribute('data-profile-path');
        this._utilityOpen = false;
        this._moreOpen = false;
        if (path) emitComponentEvent(this, 'sbc-navigate', { path });
      });
    });

    const onEscape = (ev: Event): void => {
      const e = ev as KeyboardEvent;
      if (e.key === 'Escape' && (this._moreOpen || this._utilityOpen)) {
        e.preventDefault?.();
        this._moreOpen = false;
        this._utilityOpen = false;
        this.render();
      }
    };
    navLinks?.addEventListener('keydown', onEscape);
    root.addEventListener?.('keydown', onEscape);

    root.querySelectorAll('button[data-path]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this._menuOpen) this.setUserMenuOpen(false);
        if (this._moreOpen || this._utilityOpen) {
          this._moreOpen = false;
          this._utilityOpen = false;
          this.render();
        }
        emitComponentEvent(this, 'sbc-navigate', { path: btn.getAttribute('data-path') });
      });
    });
  }
}

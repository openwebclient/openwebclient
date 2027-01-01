import { UI_KIT_EVENTS } from '../uiKitConstants.ts';
import { BaseElement, emitComponentEvent, ensureShadowRoot } from '../domUtils.ts';
import { getActiveTheme, subscribeTheme } from '../theme/index.ts';
import {
  areBrandsEqual, areNavItemsEqual, areProfilesEqual, areUtilityStatesEqual,
  bindSideNavDomEvents, DEFAULT_NAV_ITEMS, isSideNavLayout, patchSideNavActivePath, renderSideNavMarkup,
  resolveSideNavBrand, SIDE_NAV_LAYOUT, SIDE_NAV_STYLES, syncSideNavBrandAttributes,
  type SideNavBrandConfig, type SideNavItem, type SideNavLayout, type SideNavProfileConfig, type SideNavUtilityState,
} from './sideNav/index.ts';
export {
  DEFAULT_NAV_LABELS, NAV_LABEL_KEY, SIDE_NAV_EVENT, SIDE_NAV_EVENT_NAMES, SIDE_NAV_LAYOUT, isNavLabelKey, isSideNavEventName, isSideNavLayout, resolveNavLabel,
  type NavLabelKey, type NavLabelTranslator, type SideNavBrandConfig, type SideNavEventName, type SideNavItem, type SideNavLayout, type SideNavProfileConfig, type SideNavUtilityState,
} from './sideNav/index.ts';

const TOP_BAR_PRIMARY_LIMIT = 5;
const normalizeLayout = (v: string | null | undefined): SideNavLayout =>
  isSideNavLayout(v) ? v : SIDE_NAV_LAYOUT.SIDEBAR;

const BRAND_ATTRS = new Set(['brand-label', 'brand-badge', 'brand-href', 'hide-brand']);

export class SbcSideNav extends BaseElement {
  static get observedAttributes(): string[] { return ['layout', 'brand-label', 'brand-badge', 'brand-href', 'hide-brand']; }

  private _items: ReadonlyArray<SideNavItem> | null = null;
  private _activePath = '/';
  private _collapsible = false;
  private _menuOpen = false;
  private _layout: SideNavLayout = 'sidebar';
  private _moreOpen = false;
  private _utilityOpen = false;
  private _utilityState: SideNavUtilityState | null = null;
  private _profile: SideNavProfileConfig | null = null;
  private _brand: SideNavBrandConfig | null = null;
  private _syncingBrandAttrs = false;
  private _rovingCleanup: (() => void) | null = null;

  attributeChangedCallback(name: string, oldVal: string | null, next: string | null): void {
    if (name === 'layout' && next) { this.layout = normalizeLayout(next); return; }
    if (!this._syncingBrandAttrs && BRAND_ATTRS.has(name) && oldVal !== next) this.render();
  }
  set items(list: ReadonlyArray<SideNavItem> | null | undefined) {
    const next = Array.isArray(list) ? list : [];
    if (!areNavItemsEqual(this._items, next)) { this._items = next; this.render(); }
  }
  set activePath(path: string | null | undefined) {
    const next = path || '/';
    if (this._activePath === next) return;
    this._activePath = next;
    if (!patchSideNavActivePath(this.shadowRoot, this._items || DEFAULT_NAV_ITEMS, next, TOP_BAR_PRIMARY_LIMIT)) this.render();
  }
  set utilityState(val: SideNavUtilityState | null | undefined) {
    const next = val ?? null;
    if (!areUtilityStatesEqual(this._utilityState, next)) { this._utilityState = next; this.render(); }
  }
  set profile(val: SideNavProfileConfig | null | undefined) {
    const next = val ?? null;
    if (!areProfilesEqual(this._profile, next)) { this._profile = next; this.render(); }
  }
  get brand(): SideNavBrandConfig | null { return this._brand; }
  set brand(val: SideNavBrandConfig | null | undefined) {
    const next = val ?? null;
    if (areBrandsEqual(this._brand, next)) return;
    this._brand = next;
    this._syncingBrandAttrs = true;
    try { syncSideNavBrandAttributes(this, next); } finally { this._syncingBrandAttrs = false; }
    this.render();
  }

  get layout(): SideNavLayout { return this._layout; }
  set layout(value: SideNavLayout) {
    const next = normalizeLayout(value);
    if (this._layout === next) return;
    this._layout = next;
    this._moreOpen = false;
    this._utilityOpen = false;
    this.setAttribute?.('layout', next);

    if (next !== 'drawer' && !this._collapsible && this._menuOpen) { this._menuOpen = false; this.toggleAttribute?.('menu-open', false); }
    this.render();
  }

  get collapsible(): boolean { return this._collapsible; }
  set collapsible(value: boolean) {
    const next = Boolean(value);
    if (this._collapsible === next) return;
    this._collapsible = next; this.toggleAttribute?.('collapsible', next);
    if (!next && this._menuOpen) { this._menuOpen = false; this.toggleAttribute?.('menu-open', false); }
    this.render();
  }
  get menuOpen(): boolean { return this._menuOpen; }
  set menuOpen(value: boolean) {
    const next = Boolean(value);
    if (this._menuOpen === next) return;
    this._menuOpen = next; this.toggleAttribute?.('menu-open', next); this.render();
  }

  openMenu(): void { this.setUserMenuOpen(true); }
  closeMenu(): void { this.setUserMenuOpen(false); }
  toggleMenu(): void { this.setUserMenuOpen(!this._menuOpen); }
  private setUserMenuOpen(next: boolean): void {
    if (this._menuOpen === next) return;
    this._menuOpen = next;
    this.toggleAttribute?.('menu-open', next);
    this.render();
    emitComponentEvent(this, UI_KIT_EVENTS.NAV_TOGGLE, { open: next });
  }

  connectedCallback(): void {
    const attrLayout = this.getAttribute?.('layout');
    if (attrLayout) this._layout = normalizeLayout(attrLayout);
    this.registerCleanup(subscribeTheme(() => this.render()));
    this.render();
  }
  override disconnectedCallback(): void { this._rovingCleanup?.(); this._rovingCleanup = null; super.disconnectedCallback(); }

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
      brand: resolveSideNavBrand(this, this._brand, getActiveTheme().brand),
      activePath: active, activeLabel: activeItem?.label ?? 'Home',
      primaryItems: (this._layout === 'bottom-bar' && !this._menuOpen) || useTopBarOverflow ? items.slice(0, TOP_BAR_PRIMARY_LIMIT) : items,
      overflowItems: useTopBarOverflow ? items.slice(TOP_BAR_PRIMARY_LIMIT) : [],
      menuOpen: this._menuOpen, moreOpen: this._moreOpen, utilityOpen: this._utilityOpen,
      utilityState: this._utilityState, profile: this._profile,
    });

    this._rovingCleanup = bindSideNavDomEvents(root, {
      host: this, layout: this._layout,
      isMenuOpen: () => this._menuOpen, isDropdownOpen: () => this._moreOpen || this._utilityOpen,
      onToggleMenu: () => this.toggleMenu(), onCloseMenu: () => this.closeMenu(),
      onCloseUserMenu: () => this.setUserMenuOpen(false),
      onToggleMore: () => { this._moreOpen = !this._moreOpen; this._utilityOpen = false; this.render(); },
      onToggleUtility: () => { this._utilityOpen = !this._utilityOpen; this._moreOpen = false; this.render(); },
      onCloseDropdowns: () => { this._moreOpen = false; this._utilityOpen = false; this.render(); },
    });
  }
}

declare global { interface HTMLElementTagNameMap { 'sbc-side-nav': SbcSideNav; } }

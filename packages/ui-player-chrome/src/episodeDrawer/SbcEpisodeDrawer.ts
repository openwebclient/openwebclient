import {
  asInteractiveElement, BaseElement, emitComponentEvent, ensureShadowRoot, keepShadowFocus, trapModalFocusKeyDown, type DomControlLike,
} from '@openwebclient/ui-kit/dom-utils';
import {
  applyDrawerAttribute, bindEpisodeDrawerEvents, createInitialDrawerState,
  focusInitialDrawerControl, mergeEpisodeDrawerState, renderEpisodeDrawerMarkup, resolveActiveSeason,
} from './drawerMarkup.ts';
import type { EpisodeDrawerCloseDetail, EpisodeDrawerSeason, EpisodeDrawerState } from './types.ts';

const OBSERVED_ATTRS = ['open', 'active-season-number', 'current-episode-id', 'loading', 'error-message'] as const;

/** Accessible, framework-agnostic episode drawer & season picker Web Component (`<sbc-episode-drawer>`). */
export class SbcEpisodeDrawer extends BaseElement {
  private _state: EpisodeDrawerState = createInitialDrawerState();
  private _onKeyDown: ((e: KeyboardEvent) => void) | null = null;
  private _listCleanup: (() => void) | null = null;
  private _opener: (HTMLElement & DomControlLike) | null = null;
  private _wasOpen = false;
  private _syncingAttr = false;

  static get observedAttributes(): string[] { return [...OBSERVED_ATTRS]; }

  get open(): boolean { return this._state.open; }
  set open(value: boolean) {
    const next = Boolean(value);
    if (this._state.open === next) return;
    this._state.open = next;
    this.syncOpenAttribute(next);
    this.render();
  }

  get seasons(): ReadonlyArray<EpisodeDrawerSeason> { return this._state.seasons; }
  set seasons(value: ReadonlyArray<EpisodeDrawerSeason> | null | undefined) {
    this._state.seasons = Array.isArray(value) ? [...value] : [];
    const active = resolveActiveSeason(this._state.seasons, this._state.activeSeasonNumber);
    if (active) this._state.activeSeasonNumber = active.seasonNumber;
    this.render();
  }

  get activeSeasonNumber(): number { return this._state.activeSeasonNumber; }
  set activeSeasonNumber(value: number) { if (Number.isFinite(value)) { this._state.activeSeasonNumber = value; this.render(); } }

  get currentEpisodeId(): string | null { return this._state.currentEpisodeId; }
  set currentEpisodeId(value: string | null | undefined) { this._state.currentEpisodeId = value ?? null; this.render(); }

  get loading(): boolean { return this._state.loading; }
  set loading(value: boolean) { this._state.loading = Boolean(value); this.render(); }

  get errorMessage(): string | null { return this._state.errorMessage; }
  set errorMessage(value: string | null | undefined) { this._state.errorMessage = value ?? null; this.render(); }

  get drawerState(): EpisodeDrawerState { return { ...this._state, seasons: [...this._state.seasons] }; }
  set drawerState(value: Partial<EpisodeDrawerState> | null | undefined) {
    if (!value) return;
    this._state = mergeEpisodeDrawerState(this._state, value);
    this.syncOpenAttribute(this._state.open);
    this.render();
  }

  connectedCallback(): void {
    for (const attr of OBSERVED_ATTRS) {
      if (this.hasAttribute?.(attr)) applyDrawerAttribute(this._state, attr, this.getAttribute(attr));
    }
    this.render();
  }

  attributeChangedCallback(name: string, _prev: string | null, next: string | null): void {
    if (!this._syncingAttr) { applyDrawerAttribute(this._state, name, next); this.render(); }
  }

  override disconnectedCallback(): void {
    this.detachDomListeners(); this._opener = null; this._wasOpen = false;
    super.disconnectedCallback();
  }

  private syncOpenAttribute(open: boolean): void {
    this._syncingAttr = true;
    try { if (open) this.setAttribute?.('open', ''); else this.removeAttribute?.('open'); } finally { this._syncingAttr = false; }
  }

  private detachDomListeners(): void {
    this._listCleanup?.();
    this._listCleanup = null;
    if (!this._onKeyDown || typeof document === 'undefined') return;
    document.removeEventListener?.('keydown', this._onKeyDown);
    this._onKeyDown = null;
  }

  private attachKeyListener(): void {
    if (this._onKeyDown || typeof document === 'undefined' || !document.addEventListener) return;
    this._onKeyDown = (e: KeyboardEvent): void => {
      if (!this._state.open) return;
      if (e.key === 'Escape') { e.preventDefault?.(); e.stopPropagation?.(); this.requestClose('escape'); return; }
      trapModalFocusKeyDown(this.shadowRoot, e);
    };
    document.addEventListener('keydown', this._onKeyDown);
  }

  private requestClose(reason: EpisodeDrawerCloseDetail['reason']): void {
    if (this._state.open) { this.open = false; emitComponentEvent(this, 'sbc-drawer-close', { reason }); }
  }

  private selectSeason(seasonNumber: number): void {
    if (!Number.isFinite(seasonNumber) || this._state.activeSeasonNumber === seasonNumber) return;
    this._state.activeSeasonNumber = seasonNumber; this.render();
    emitComponentEvent(this, 'sbc-season-change', { seasonNumber });
  }

  private selectEpisode(episodeId: string): void {
    const episode = resolveActiveSeason(this._state.seasons, this._state.activeSeasonNumber)?.episodes.find((ep) => ep.id === episodeId);
    if (!episode) return;
    this._state.currentEpisodeId = episode.id;
    this.render();
    emitComponentEvent(this, 'sbc-episode-select', { episodeId: episode.id, seasonNumber: episode.seasonNumber, episode });
  }

  /** Renders or clears the episode drawer Shadow DOM and manages modal focus lifecycle. */
  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    if (!this._state.open) {
      this.detachDomListeners();
      root.innerHTML = '';
      if (this._wasOpen) { this._wasOpen = false; const opener = this._opener; this._opener = null; opener?.focus?.(); }
      return;
    }

    const justOpened = !this._wasOpen;
    if (justOpened) {
      this._wasOpen = true;
      this._opener = typeof document !== 'undefined' ? asInteractiveElement(document.activeElement) : null;
    }
    const restoreFocus = justOpened ? null : keepShadowFocus(root, ['data-episode-id', 'data-season-number', 'data-action']);
    this._listCleanup?.();
    this.attachKeyListener();
    root.innerHTML = renderEpisodeDrawerMarkup(this._state);

    this._listCleanup = bindEpisodeDrawerEvents(root, {
      onClose: (reason) => this.requestClose(reason),
      onSelectSeason: (num) => this.selectSeason(num),
      onSelectEpisode: (id) => this.selectEpisode(id),
    });

    if (justOpened) focusInitialDrawerControl(root);
    else restoreFocus?.();
  }
}

declare global { interface HTMLElementTagNameMap { 'sbc-episode-drawer': SbcEpisodeDrawer; } }

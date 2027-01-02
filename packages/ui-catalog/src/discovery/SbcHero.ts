import { adoptSharedStyles, canPlayAmbientPreview, detectRuntimeAmbientPreviewGate, teardownAmbientVideo, type AmbientPreviewGateInput } from '@openwebclient/ui-kit';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, keepShadowFocus } from '@openwebclient/ui-kit/dom-utils';
import { getActiveTheme, subscribeTheme } from '@openwebclient/ui-kit/theme';
import { HERO_ICONS, HERO_STYLES } from './helpers/heroStyles.ts';
import { patchHeroDomInPlace } from './helpers/heroDomPatch.ts';
import { CATALOG_EVENT, HERO_BUSY_ACTION, HERO_OBSERVED_ATTR, type HeroBusyAction } from './catalogEnums.ts';
import { CATALOG_DETAILS_LABEL_KEY, resolveCatalogDetailsCopy, type CatalogDetailsLabelKey } from '../catalogDetailsCopy.ts';

/** Featured showcase title metadata displayed in the `SbcHero` cinema billboard. */
export interface HeroItemLike {
  id: string; title: string; synopsis?: string; rating?: string; year?: number | string | null; kind?: string;
  durationLabel?: string; backdropUrl?: string; posterUrl?: string; previewUrl?: string; inWatchlist?: boolean;
  [key: string]: unknown;
}

const DEFAULT_HERO_ITEM: HeroItemLike = Object.freeze({
  id: 'featured-1', title: 'Featured Program', rating: 'PG', year: 2026, kind: 'FEATURE', durationLabel: '60m',
  synopsis: 'Unbranded reference media item composed for browser, Smart TV, and game console clients.',
});
const FOCUS_ATTRS = ['data-action', 'data-preview-toggle', 'data-preview-mute'];

export class SbcHero extends BaseElement {
  static observedAttributes = [HERO_OBSERVED_ATTR.PREVIEW_URL, HERO_OBSERVED_ATTR.FULL_BLEED];
  private _item: HeroItemLike | null = null;
  private _previewUrl = '';
  private _previewGate: AmbientPreviewGateInput | null = null;
  private _previewActive = false;
  private _muted = true;
  private _autoplayPreview = false;
  private _fullBleed = false;
  private _inWatchlist = false;
  private _busyAction: HeroBusyAction | null = null;
  private _renderedVideoKey = '';
  private _currentItem: HeroItemLike = DEFAULT_HERO_ITEM;

  set busyAction(v: HeroBusyAction | null | undefined) { const n = v ?? null; if (n !== this._busyAction) { this._busyAction = n; this.render(); } }

  get inWatchlist(): boolean { return this._inWatchlist || Boolean(this._item?.inWatchlist); }
  set inWatchlist(val: boolean) { const next = Boolean(val); if (this._inWatchlist !== next) { this._inWatchlist = next; this.render(); } }

  get previewUrl(): string { return this._previewUrl || this.getAttribute?.('preview-url') || (typeof this._item?.previewUrl === 'string' ? this._item.previewUrl : ''); }
  set previewUrl(val: string | null | undefined) {
    this._previewUrl = typeof val === 'string' ? val.trim() : '';
    this._previewActive = Boolean(this._previewUrl && this.isPreviewAllowed());
    this.render();
  }

  get previewGate(): AmbientPreviewGateInput | null { return this._previewGate; }
  set previewGate(val: AmbientPreviewGateInput | null | undefined) {
    this._previewGate = val ?? null;
    if (!this.isPreviewAllowed()) this._previewActive = false;
    this.render();
  }

  set item(val: HeroItemLike | null | undefined) {
    this._item = val || null;
    const explicitUrl = Boolean(this._previewUrl || this.getAttribute?.('preview-url'));
    this._previewActive = Boolean((this._autoplayPreview || explicitUrl) && this.previewUrl && this.isPreviewAllowed());
    this.render();
  }

  get autoplayPreview(): boolean { return this._autoplayPreview; }
  set autoplayPreview(val: boolean) {
    this._autoplayPreview = Boolean(val);
    this._previewActive = Boolean(this._autoplayPreview && this.previewUrl && this.isPreviewAllowed());
    this.render();
  }

  get fullBleed(): boolean { return this._fullBleed; }
  set fullBleed(val: boolean) { this._fullBleed = Boolean(val); this.toggleAttribute?.('full-bleed', this._fullBleed); }

  attributeChangedCallback(name: string, _prev: string | null, next: string | null): void {
    if (name === HERO_OBSERVED_ATTR.FULL_BLEED) this._fullBleed = next !== null;
    if (name === HERO_OBSERVED_ATTR.PREVIEW_URL) {
      this._previewUrl = next?.trim() ?? '';
      this._previewActive = Boolean(this._previewUrl && this.isPreviewAllowed());
      this.render();
    }
  }

  connectedCallback(): void {
    if (this.hasAttribute?.('full-bleed')) this._fullBleed = true;
    const attrPreview = this.getAttribute?.('preview-url')?.trim() ?? '';
    if (attrPreview) { this._previewUrl = attrPreview; this._previewActive = this.isPreviewAllowed(); }
    this.registerCleanup(subscribeTheme(() => this.render()));
    this.render();
  }

  override disconnectedCallback(): void {
    this._renderedVideoKey = '';
    teardownAmbientVideo(this.shadowRoot, 'video');
    super.disconnectedCallback();
  }
  private isPreviewAllowed(): boolean { return canPlayAmbientPreview(detectRuntimeAmbientPreviewGate(this._previewGate ?? undefined)); }
  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const item = this._item || DEFAULT_HERO_ITEM;
    this._currentItem = item;
    const theme = getActiveTheme();
    const kind = typeof item.kind === 'string' && item.kind ? item.kind : resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.HERO_KIND_FALLBACK);
    const dur = typeof item.durationLabel === 'string' && item.durationLabel ? ` · ${item.durationLabel}` : '';

    const artUrl = (typeof item.backdropUrl === 'string' && item.backdropUrl) || (typeof item.posterUrl === 'string' && item.posterUrl) || '';
    const previewUrl = this.previewUrl;
    const showVideo = this._previewActive && Boolean(previewUrl) && this.isPreviewAllowed();

    const listed = this.inWatchlist;
    const b = this._busyAction;
    const nextVideoKey = showVideo ? `${item.id}::${previewUrl}` : '';

    if (showVideo && this._renderedVideoKey === nextVideoKey && patchHeroDomInPlace({
      root, kind, rating: item.rating || 'NR', year: item.year, dur, title: item.title, synopsis: item.synopsis || '',
      busy: b, playCtaLabel: theme.brand.playCtaLabel, listed, muted: this._muted,
    })) {
      return;
    }

    const rf = keepShadowFocus(root, FOCUS_ATTRS);
    teardownAmbientVideo(root, 'video');
    this._renderedVideoKey = nextVideoKey;
    const a = ' aria-disabled="true" aria-busy="true"';
    const copy = (k: CatalogDetailsLabelKey): string => escapeHtml(resolveCatalogDetailsCopy(k));
    const wlLabel = copy(b === HERO_BUSY_ACTION.WATCHLIST ? CATALOG_DETAILS_LABEL_KEY.HERO_UPDATING : listed ? CATALOG_DETAILS_LABEL_KEY.HERO_REMOVE_LIST : CATALOG_DETAILS_LABEL_KEY.HERO_ADD_LIST);

    root.innerHTML = `<section class="hero"><div class="hero-media">${artUrl ? `<img class="hero-img" src="${escapeHtml(artUrl)}" alt="" />` : ''}${showVideo ? `<video class="hero-video" src="${escapeHtml(previewUrl)}" ${artUrl ? `poster="${escapeHtml(artUrl)}"` : ''} autoplay playsinline loop preload="metadata" ${this._muted ? 'muted' : ''}></video>` : ''}<div class="hero-scrim-h" aria-hidden="true"></div><div class="hero-scrim-v" aria-hidden="true"></div></div><div class="hero-body"><div class="eyebrow"><span class="kind-pill">${escapeHtml(kind)}</span><span class="meta">${escapeHtml(item.rating || resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.CAROUSEL_RATING_FALLBACK))} · ${escapeHtml(item.year || '')}${escapeHtml(dur)}</span></div><h2>${escapeHtml(item.title)}</h2><p>${escapeHtml(item.synopsis || '')}</p><div class="actions"><button type="button" class="cta play" data-action="play"${b === HERO_BUSY_ACTION.PLAY ? a : ''}>${HERO_ICONS.play}<span>${escapeHtml(b === HERO_BUSY_ACTION.PLAY ? resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.HERO_LOADING) : theme.brand.playCtaLabel)}</span></button><button type="button" class="cta secondary" data-action="watchlist" aria-pressed="${listed ? 'true' : 'false'}"${b === HERO_BUSY_ACTION.WATCHLIST ? a : ''}>${listed ? '✓' : HERO_ICONS.plus}<span>${wlLabel}</span></button><button type="button" class="cta secondary" data-action="details">${HERO_ICONS.info}<span>${copy(CATALOG_DETAILS_LABEL_KEY.HERO_MORE_INFO)}</span></button></div></div>${previewUrl ? `<div class="preview-controls">${showVideo ? `<button type="button" class="icon-btn" data-preview-mute="true" aria-label="${this._muted ? copy(CATALOG_DETAILS_LABEL_KEY.HERO_UNMUTE_ARIA) : copy(CATALOG_DETAILS_LABEL_KEY.HERO_MUTE_ARIA)}">${this._muted ? HERO_ICONS.volOff : HERO_ICONS.volOn}<span>${this._muted ? copy(CATALOG_DETAILS_LABEL_KEY.HERO_MUTED) : copy(CATALOG_DETAILS_LABEL_KEY.HERO_SOUND)}</span></button>` : ''}<button type="button" class="icon-btn" data-preview-toggle="true" aria-pressed="${showVideo ? 'true' : 'false'}">${showVideo ? copy(CATALOG_DETAILS_LABEL_KEY.HERO_STOP_PREVIEW) : copy(CATALOG_DETAILS_LABEL_KEY.HERO_PREVIEW)}</button></div>` : ''}</section>`;
    adoptSharedStyles(root, 'sbc-hero', HERO_STYLES);

    root.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.getAttribute('aria-disabled') === 'true' || btn.hasAttribute('disabled')) return;
        emitComponentEvent(this, CATALOG_EVENT.HERO_ACTION, { action: btn.getAttribute('data-action'), item: this._currentItem });
      });
    });
    root.querySelector('[data-preview-toggle]')?.addEventListener('click', () => { this._previewActive = !this._previewActive && this.isPreviewAllowed(); this.render(); });
    root.querySelector('[data-preview-mute]')?.addEventListener('click', () => { this._muted = !this._muted; this.render(); });
    rf?.();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-hero': SbcHero;
  }
}

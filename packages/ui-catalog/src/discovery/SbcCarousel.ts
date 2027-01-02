import { getDefaultViewportReclaimer } from '@openwebclient/primitives/memory';
import { adoptSharedStyles } from '@openwebclient/ui-kit';
import {
  asInteractiveElement,
  BaseElement,
  bindRovingFocusRow,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '@openwebclient/ui-kit/dom-utils';
import { subscribeTheme } from '@openwebclient/ui-kit/theme';
import { renderCarouselCardHtml, type CarouselCardItem } from './helpers/carouselCardMarkup.ts';
import { CAROUSEL_STYLES } from './helpers/carouselStyles.ts';
import { CATALOG_DETAILS_LABEL_KEY, resolveCatalogDetailsCopy } from '../catalogDetailsCopy.ts';

export type { CarouselCardItem } from './helpers/carouselCardMarkup.ts';

const CHEVRON_LEFT_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
  'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="m15 18-6-6 6-6"/></svg>';

const CHEVRON_RIGHT_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
  'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="m9 18 6-6-6-6"/></svg>';

export class SbcCarousel extends BaseElement {
  private _title = '';
  private _items: ReadonlyArray<CarouselCardItem> = [];
  private _reclaimed = false;
  private _lockedHeightPx = 250;
  private _unobserve: (() => void) | null = null;

  set titleText(val: string | null | undefined) {
    this._title = val || '';
    this.render();
  }

  set items(list: ReadonlyArray<CarouselCardItem> | null | undefined) {
    this._items = Array.isArray(list) ? list : [];
    this.render();
  }

  connectedCallback(): void {
    this.registerCleanup(subscribeTheme(() => this.render()));
    this._unobserve?.();

    this._unobserve = getDefaultViewportReclaimer().observe(this, {
      isPinned: () => Boolean(this.shadowRoot?.activeElement),
      onEnter: () => {
        if (!this._reclaimed) return;
        this._reclaimed = false;
        this.render();
      },
      onLeave: () => {
        if (this._reclaimed || this._items.length === 0) return;
        const measured = typeof this.offsetHeight === 'number' && this.offsetHeight > 80 ? this.offsetHeight : 250;
        this._lockedHeightPx = measured;
        this._reclaimed = true;
        this.render();
      },
    });

    this.render();
  }

  override disconnectedCallback(): void {
    this._unobserve?.();
    this._unobserve = null;
    this._reclaimed = false;
    super.disconnectedCallback();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const title = this._title || this.getAttribute('title') || resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.CAROUSEL_TITLE_FALLBACK);
    const items = this._items || [];
    const titleUnit = items.length === 1
      ? resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.CAROUSEL_TITLE_SINGULAR)
      : resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.CAROUSEL_TITLE_PLURAL);
    const scrollPrefix = escapeHtml(resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.CAROUSEL_SCROLL_PREFIX));
    const scrollLeft = escapeHtml(resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.CAROUSEL_SCROLL_LEFT));
    const scrollRight = escapeHtml(resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.CAROUSEL_SCROLL_RIGHT));

    root.innerHTML = `
      <section style="contain-intrinsic-size:auto ${this._lockedHeightPx}px">
        <div class="row-head">
          <h3>${escapeHtml(title)}</h3>
          <div class="row-meta">
            <span class="count">${items.length} ${escapeHtml(titleUnit)}</span>
            ${
              items.length > 2
                ? `<div class="rail-controls">
                    <button type="button" class="rail-nav" data-scroll="-1" aria-label="${scrollPrefix} ${escapeHtml(title)} ${scrollLeft}">${CHEVRON_LEFT_SVG}</button>
                    <button type="button" class="rail-nav" data-scroll="1" aria-label="${scrollPrefix} ${escapeHtml(title)} ${scrollRight}">${CHEVRON_RIGHT_SVG}</button>
                  </div>`
                : ''
            }
          </div>
        </div>
        ${
          this._reclaimed
            ? `<div class="rail-placeholder" data-reclaimed="true" aria-hidden="true" style="min-height:${Math.max(150, this._lockedHeightPx - 44)}px"></div>`
            : `<div class="rail">${items.map(renderCarouselCardHtml).join('')}</div>`
        }
      </section>
    `;
    adoptSharedStyles(root, 'sbc-carousel', CAROUSEL_STYLES);

    if (this._reclaimed) return;

    const railEl = asInteractiveElement(root.querySelector('.rail'));
    this.registerCleanup(bindRovingFocusRow(railEl, '.card', { orientation: 'horizontal' }));
    root.querySelectorAll('.rail-nav').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dir = Number(btn.getAttribute('data-scroll') || '1');
        railEl?.scrollBy?.({ left: dir * 620, behavior: 'smooth' });
      });
    });

    root.querySelectorAll('.card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const item = items.find((entry) => entry.id === id);
        emitComponentEvent(this, 'sbc-select-item', { id, item });
      });
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-carousel': SbcCarousel;
  }
}

import { adoptSharedStyles } from '@openwebclient/ui-kit';
import { BaseElement, emitComponentEvent, ensureShadowRoot, keepShadowFocus } from '@openwebclient/ui-kit/dom-utils';
import { CATALOG_EVENT } from './catalogEnums.ts';
import {
  renderContentDetailsHtml, resolveContentDetailsKind,
  type ContentBreadcrumb, type ContentCollectionItem, type ContentDetailsBusyState, type ContentDetailsItem,
  type ContentDetailsKind, type ContentEpisodeLike, type ContentFeaturedEpisode, type ContentLiveScheduleEntry, type ContentSeasonLike,
} from './helpers/contentDetailsMarkup.ts';
import { CONTENT_DETAILS_STYLES } from './helpers/contentDetailsStyles.ts';

export {
  resolveContentDetailsKind,
  type ContentBreadcrumb, type ContentCollectionItem, type ContentDetailsBusyState, type ContentDetailsItem,
  type ContentDetailsKind, type ContentEpisodeLike, type ContentFeaturedEpisode, type ContentLiveScheduleEntry, type ContentSeasonLike,
};

type BusyAction = NonNullable<ContentDetailsBusyState['action']>;
const FOCUS_ATTRS = ['data-action', 'data-season', 'data-episode', 'data-crumb-path', 'data-collection-item'] as const;
const off = (btn: Element): boolean => btn.hasAttribute('disabled') || btn.getAttribute('aria-disabled') === 'true';

export class SbcContentDetails extends BaseElement {
  private _item: ContentDetailsItem | null = null;
  private _inWatchlist = false;
  private _busyAction: BusyAction | null = null;
  private _busyEpisodeId: string | null = null;

  get inWatchlist(): boolean { return this._inWatchlist || Boolean(this._item?.inWatchlist); }
  set inWatchlist(v: boolean) { const n = Boolean(v); if (n !== this._inWatchlist) { this._inWatchlist = n; this.render(); } }
  set busyAction(v: BusyAction | null | undefined) { const n = v ?? null; if (n !== this._busyAction) { this._busyAction = n; this.render(); } }
  set busyEpisodeId(v: string | null | undefined) { const n = v ?? null; if (n !== this._busyEpisodeId) { this._busyEpisodeId = n; this.render(); } }
  set item(v: ContentDetailsItem | null | undefined) { this._item = v || null; this.render(); }
  connectedCallback(): void { this.render(); }

  /** Updates the active season and re-renders only this details component. */
  selectSeason(seasonId: string): boolean {
    const item = this._item;
    if (!item || !item.seasons?.some((s) => s.id === seasonId)) return false;
    this._item = { ...item, activeSeasonId: seasonId };
    this.render();
    return true;
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const item = this._item;
    if (!item) { root.innerHTML = ''; return; }

    const rf = keepShadowFocus(root, FOCUS_ATTRS);
    root.innerHTML = renderContentDetailsHtml(item, this.inWatchlist, { action: this._busyAction, episodeId: this._busyEpisodeId });
    adoptSharedStyles(root, 'sbc-content-details', CONTENT_DETAILS_STYLES);
    this.bindEvents(root, item);
    rf?.();
  }

  private on(root: ParentNode, selector: string, fn: (btn: Element) => void): void {
    root.querySelectorAll(selector).forEach((btn) => btn.addEventListener('click', () => fn(btn)));
  }

  private bindEvents(root: ShadowRoot, item: ContentDetailsItem): void {
    const eps = Array.isArray(item.episodes) ? item.episodes : [];
    const col = Array.isArray(item.collectionItems) ? item.collectionItems : [];

    this.on(root, 'button[data-crumb-path]', (btn) => { const path = btn.getAttribute('data-crumb-path'); if (path) emitComponentEvent(this, CATALOG_EVENT.NAVIGATE, { path }); });
    this.on(root, 'button[data-action]', (btn) => { if (!off(btn)) emitComponentEvent(this, CATALOG_EVENT.DETAILS_ACTION, { action: btn.getAttribute('data-action'), item }); });

    this.on(root, 'button[data-season]', (btn) => { const seasonId = btn.getAttribute('data-season'); if (seasonId) emitComponentEvent(this, CATALOG_EVENT.SELECT_SEASON, { item, seasonId }); });
    this.on(root, 'button[data-featured-episode]', () => {
      if (item.featuredEpisode) emitComponentEvent(this, CATALOG_EVENT.SELECT_EPISODE, { item: this._item, episode: item.featuredEpisode });
    });
    this.on(root, 'button[data-episode]', (btn) => {
      if (off(btn)) return;
      const episode = eps.find((entry) => entry.id === btn.getAttribute('data-episode'));
      emitComponentEvent(this, CATALOG_EVENT.SELECT_EPISODE, { item: this._item, episode });
    });

    this.on(root, 'button[data-collection-item]', (btn) => {
      const selected = col.find((entry) => entry.id === btn.getAttribute('data-collection-item'));
      if (selected) emitComponentEvent(this, CATALOG_EVENT.SELECT_ITEM, { id: selected.id, item: selected });
    });
  }

}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-content-details': SbcContentDetails;
  }
}

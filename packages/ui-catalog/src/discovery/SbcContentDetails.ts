import { BaseElement, emitComponentEvent, ensureShadowRoot } from '@openwebclient/ui-kit/dom-utils';
import {
  renderContentDetailsHtml,
  resolveContentDetailsKind,
  type ContentBreadcrumb,
  type ContentCollectionItem,
  type ContentDetailsItem,
  type ContentDetailsKind,
  type ContentEpisodeLike,
  type ContentLiveScheduleEntry,
  type ContentSeasonLike,
} from './helpers/contentDetailsMarkup.ts';
import { CONTENT_DETAILS_STYLES } from './helpers/contentDetailsStyles.ts';

export {
  resolveContentDetailsKind,
  type ContentBreadcrumb,
  type ContentCollectionItem,
  type ContentDetailsItem,
  type ContentDetailsKind,
  type ContentEpisodeLike,
  type ContentLiveScheduleEntry,
  type ContentSeasonLike,
};

export class SbcContentDetails extends BaseElement {
  private _item: ContentDetailsItem | null = null;
  private _inWatchlist = false;

  get inWatchlist(): boolean {
    return this._inWatchlist || Boolean(this._item?.inWatchlist);
  }

  set inWatchlist(val: boolean) {
    const next = Boolean(val);
    if (this._inWatchlist === next) return;

    this._inWatchlist = next;
    this.render();
  }

  set item(val: ContentDetailsItem | null | undefined) {
    this._item = val || null;
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const item = this._item;
    if (!item) {
      root.innerHTML = '';
      return;
    }

    const episodes = Array.isArray(item.episodes) ? item.episodes : [];
    const collectionItems = Array.isArray(item.collectionItems) ? item.collectionItems : [];

    root.innerHTML = `<style>${CONTENT_DETAILS_STYLES}</style>${renderContentDetailsHtml(item, this.inWatchlist)}`;

    root.querySelectorAll('button[data-crumb-path]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const path = btn.getAttribute('data-crumb-path');
        if (path) emitComponentEvent(this, 'sbc-navigate', { path });
      });
    });

    root.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, 'sbc-details-action', { action: btn.getAttribute('data-action'), item });
      });
    });

    root.querySelectorAll('button[data-season]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const seasonId = btn.getAttribute('data-season');
        emitComponentEvent(this, 'sbc-select-season', { item, seasonId });
      });
    });

    root.querySelectorAll('button[data-episode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const epId = btn.getAttribute('data-episode');
        const episode = episodes.find((e) => e.id === epId);
        emitComponentEvent(this, 'sbc-select-episode', { item, episode });
      });
    });

    root.querySelectorAll('button[data-collection-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-collection-item');
        const selected = collectionItems.find((entry) => entry.id === id);
        if (selected) emitComponentEvent(this, 'sbc-select-item', { id: selected.id, item: selected });
      });
    });
  }
}

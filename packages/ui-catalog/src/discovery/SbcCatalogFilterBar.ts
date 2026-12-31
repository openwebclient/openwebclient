import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, readElementValue, tComponent } from '@openwebclient/ui-kit/dom-utils';
import {
  CATALOG_AUDIO_FILTER,
  CATALOG_EVENT,
  CATALOG_MEDIA_TYPE_FILTER,
  CATALOG_SEASON_FILTER,
  CATALOG_SORT_ORDER,
  isCatalogAudioFilter,
  isCatalogMediaTypeFilter,
  isCatalogSeasonFilter,
  isCatalogSortOrder,
  type CatalogAudioFilter,
  type CatalogMediaTypeFilter,
  type CatalogSeasonFilter,
  type CatalogSortOrder,
} from './catalogEnums.ts';

/** Active faceted catalog filter selection emitted on `sbc-catalog-filter`. */
export interface CatalogFilterState {
  audio: CatalogAudioFilter;
  mediaType: CatalogMediaTypeFilter;
  season: CatalogSeasonFilter;
  sort: CatalogSortOrder;
  genre: string;
}

const DEFAULT_FILTER: CatalogFilterState = {
  audio: CATALOG_AUDIO_FILTER.ALL,
  mediaType: CATALOG_MEDIA_TYPE_FILTER.ALL,
  season: CATALOG_SEASON_FILTER.ALL,
  sort: CATALOG_SORT_ORDER.POPULAR,
  genre: 'all',
};

const FILTER_CSS = `:host{display:block;font-family:var(--sbc-font-sans,system-ui,sans-serif);color:var(--sbc-text,#f5f7fa)}
.bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:12px 14px;background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:10px}
label{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--sbc-text-muted)}
select,button{background:var(--sbc-surface-alt);color:var(--sbc-text);border:1px solid var(--sbc-border-strong);border-radius:6px;padding:6px 9px;font-size:12px}
button{cursor:pointer;font-weight:700}
select:hover,button:hover{border-color:var(--sbc-border-hover, rgba(255,255,255,.28));background:var(--sbc-surface-elevated)}
`;

/** Faceted catalog filter bar supporting Sub/Dub audio, media type, season, genre & sort. */
export class SbcCatalogFilterBar extends BaseElement {
  #filters: CatalogFilterState = { ...DEFAULT_FILTER };
  #genres: string[] = ['all', 'Action', 'Sci-Fi', 'Drama', 'Comedy', 'Fantasy'];

  set filters(value: Partial<CatalogFilterState>) {
    this.#filters = { ...DEFAULT_FILTER, ...(value || {}) };
    this.render();
  }
  get filters(): CatalogFilterState { return { ...this.#filters }; }

  set genres(value: ReadonlyArray<string>) {
    this.#genres = Array.isArray(value) && value.length > 0 ? [...value] : ['all'];
    this.render();
  }

  connectedCallback(): void { this.render(); }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const f = this.#filters;
    const sel = (id: string, opts: ReadonlyArray<[string, string]>, cur: string) =>
      `<select id="${id}">${opts.map(([v, l]) => `<option value="${escapeHtml(v)}" ${cur === v ? 'selected' : ''}>${escapeHtml(l)}</option>`).join('')}</select>`;

    root.innerHTML = `<style>${FILTER_CSS}</style>
      <section class="bar" aria-label="Catalog Filters">
        <strong>${escapeHtml(tComponent('catalog.filters', 'Filters'))}</strong>
        <label>Audio ${sel('f-audio', [['all', 'Sub & Dub'], ['sub', 'Subtitled'], ['dub', 'Dubbed']], f.audio)}</label>
        <label>Type ${sel('f-type', [['all', 'All'], ['series', 'Series'], ['movie', 'Movies'], ['music', 'Music']], f.mediaType)}</label>
        <label>Season ${sel('f-season', [['all', 'All'], ['winter', 'Winter'], ['spring', 'Spring'], ['summer', 'Summer'], ['fall', 'Fall']], f.season)}</label>
        <label>Genre ${sel('f-genre', this.#genres.map((g) => [g, g === 'all' ? 'All Genres' : g]), f.genre)}</label>
        <label>Sort ${sel('f-sort', [['popular', 'Popular'], ['newest', 'Newly Added'], ['alphabetical', 'A-Z']], f.sort)}</label>
        <button id="btn-reset" type="button">Reset</button>
      </section>`;

    const emitChange = () => {
      const rawAudio = readElementValue(root.querySelector('#f-audio'), CATALOG_AUDIO_FILTER.ALL);
      const rawType = readElementValue(root.querySelector('#f-type'), CATALOG_MEDIA_TYPE_FILTER.ALL);
      const rawSeason = readElementValue(root.querySelector('#f-season'), CATALOG_SEASON_FILTER.ALL);
      const rawSort = readElementValue(root.querySelector('#f-sort'), CATALOG_SORT_ORDER.POPULAR);

      this.#filters = {
        audio: isCatalogAudioFilter(rawAudio) ? rawAudio : CATALOG_AUDIO_FILTER.ALL,
        mediaType: isCatalogMediaTypeFilter(rawType) ? rawType : CATALOG_MEDIA_TYPE_FILTER.ALL,
        season: isCatalogSeasonFilter(rawSeason) ? rawSeason : CATALOG_SEASON_FILTER.ALL,
        genre: readElementValue(root.querySelector('#f-genre'), 'all') || 'all',
        sort: isCatalogSortOrder(rawSort) ? rawSort : CATALOG_SORT_ORDER.POPULAR,
      };
      emitComponentEvent(this, CATALOG_EVENT.FILTER, { ...this.#filters });
    };

    for (const id of ['f-audio', 'f-type', 'f-season', 'f-genre', 'f-sort']) {
      root.querySelector(`#${id}`)?.addEventListener('change', emitChange);
    }
    root.querySelector('#btn-reset')?.addEventListener('click', () => {
      this.#filters = { ...DEFAULT_FILTER };
      emitComponentEvent(this, CATALOG_EVENT.FILTER, { ...this.#filters });
      this.render();
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-catalog-filter-bar': SbcCatalogFilterBar;
  }
}

import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { CATALOG_LABEL_KEY, resolveCatalogCopy, type CatalogLabelKey } from '../catalogCopy.ts';
import { SBC_DESIGN_TOKENS } from '@openwebclient/ui-kit/tokens';
import {
  CATALOG_EVENT,
  isMusicHubTab,
  MUSIC_HUB_TAB,
  type MusicHubTab,
} from '../discovery/catalogEnums.ts';

/** Album tracklist, time-synced lyrics, and audiobook chapter markers for `SbcMusicHub`. */
export interface MusicHubState {
  albumTitle?: string;
  artistName?: string;
  tracks: ReadonlyArray<{ id: string; title: string; durationLabel?: string }>;
  lyrics?: ReadonlyArray<{ timeSec: number; text: string }>;
  chapters?: ReadonlyArray<{ id: string; title: string; startSec: number }>;
  currentTimeSec?: number;
}

export class SbcMusicHub extends BaseElement {
  private _state: MusicHubState = { tracks: [] };
  private _tab: MusicHubTab = MUSIC_HUB_TAB.TRACKS;

  set musicState(val: MusicHubState | null | undefined) {
    this._state = val ?? { tracks: [] };
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const st = this._state;
    const nowSec = st.currentTimeSec ?? 0;
    const copy = (key: CatalogLabelKey): string => escapeHtml(resolveCatalogCopy(key));

    let bodyHtml = '';
    if (this._tab === MUSIC_HUB_TAB.LYRICS) {
      const lines = st.lyrics ?? [];
      bodyHtml = lines.length
        ? lines.map((l) => `<div class="line ${l.timeSec <= nowSec ? 'active' : ''}">${escapeHtml(l.text)}</div>`).join('')
        : `<div class="muted">${copy(CATALOG_LABEL_KEY.MUSIC_NO_LYRICS)}</div>`;
    } else if (this._tab === MUSIC_HUB_TAB.CHAPTERS) {
      const chapters = st.chapters ?? [];
      bodyHtml = chapters.length
        ? chapters.map((c) => `<div class="item"><span>${escapeHtml(c.title)}</span><button type="button" data-chapter="${c.startSec}">${copy(CATALOG_LABEL_KEY.MUSIC_JUMP)} (${c.startSec}s)</button></div>`).join('')
        : `<div class="muted">${copy(CATALOG_LABEL_KEY.MUSIC_NO_CHAPTERS)}</div>`;
    } else {
      bodyHtml = st.tracks.length
        ? st.tracks.map((t) => `<div class="item"><span>${escapeHtml(t.title)} <span class="muted">${escapeHtml(t.durationLabel || '')}</span></span><button type="button" data-play="${escapeHtml(t.id)}">${copy(CATALOG_LABEL_KEY.MUSIC_PLAY)}</button></div>`).join('')
        : `<div class="muted">${copy(CATALOG_LABEL_KEY.MUSIC_NO_TRACKS)}</div>`;
    }

    root.innerHTML = `
      <style>
        .hub { background:${SBC_DESIGN_TOKENS.surface}; border:1px solid ${SBC_DESIGN_TOKENS.border}; border-radius:${SBC_DESIGN_TOKENS.radiusMd}; padding:1rem; color:${SBC_DESIGN_TOKENS.text}; font-family:${SBC_DESIGN_TOKENS.fontSans}; display:grid; gap:0.75rem; }
        .row { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; }
        .item { display:flex; justify-content:space-between; align-items:center; background:${SBC_DESIGN_TOKENS.surfaceAlt}; padding:0.45rem 0.7rem; border-radius:${SBC_DESIGN_TOKENS.radiusSm}; }
        .line { padding:0.2rem 0; color:${SBC_DESIGN_TOKENS.textMuted}; } .line.active { color:${SBC_DESIGN_TOKENS.accent}; font-weight:700; }
        .muted { color:${SBC_DESIGN_TOKENS.textMuted}; font-size:0.82rem; }
        button { padding:0.35rem 0.7rem; border-radius:${SBC_DESIGN_TOKENS.radiusSm}; border:1px solid ${SBC_DESIGN_TOKENS.borderStrong}; background:${SBC_DESIGN_TOKENS.surfaceAlt}; color:${SBC_DESIGN_TOKENS.text}; cursor:pointer; font-weight:600; }
        button.tab-active { background:${SBC_DESIGN_TOKENS.primary}; border-color:${SBC_DESIGN_TOKENS.accent}; }
      </style>
      <section class="hub" aria-label="${copy(CATALOG_LABEL_KEY.MUSIC_ARIA)}">
        <div class="row">
          <div><strong>${escapeHtml(st.albumTitle || resolveCatalogCopy(CATALOG_LABEL_KEY.MUSIC_ALBUM_FALLBACK))}</strong> <span class="muted">${escapeHtml(st.artistName || '')}</span></div>
          <button type="button" data-action="instant-mix">${copy(CATALOG_LABEL_KEY.MUSIC_INSTANT_MIX)}</button>
        </div>
        <div class="row">
          <button type="button" class="${this._tab === MUSIC_HUB_TAB.TRACKS ? 'tab-active' : ''}" data-tab="${MUSIC_HUB_TAB.TRACKS}">${copy(CATALOG_LABEL_KEY.MUSIC_TAB_TRACKS)}</button>
          <button type="button" class="${this._tab === MUSIC_HUB_TAB.LYRICS ? 'tab-active' : ''}" data-tab="${MUSIC_HUB_TAB.LYRICS}">${copy(CATALOG_LABEL_KEY.MUSIC_TAB_LYRICS)}</button>
          <button type="button" class="${this._tab === MUSIC_HUB_TAB.CHAPTERS ? 'tab-active' : ''}" data-tab="${MUSIC_HUB_TAB.CHAPTERS}">${copy(CATALOG_LABEL_KEY.MUSIC_TAB_CHAPTERS)}</button>
        </div>
        <div style="display:grid;gap:0.4rem;">${bodyHtml}</div>
      </section>
    `;

    root.querySelectorAll('button[data-tab]').forEach((b) =>
      b.addEventListener('click', () => {
        const raw = b.getAttribute('data-tab');
        this._tab = isMusicHubTab(raw) ? raw : MUSIC_HUB_TAB.TRACKS;
        this.render();
      }),
    );

    root.querySelector('button[data-action="instant-mix"]')?.addEventListener('click', () => {
      emitComponentEvent(this, CATALOG_EVENT.MUSIC_ACTION, { action: 'instant-mix', artistName: st.artistName });
    });

    root.querySelectorAll('button[data-play]').forEach((b) =>
      b.addEventListener('click', () => {
        emitComponentEvent(this, CATALOG_EVENT.MUSIC_ACTION, { action: 'play-track', trackId: b.getAttribute('data-play') });
      }),
    );
    root.querySelectorAll('button[data-chapter]').forEach((b) =>
      b.addEventListener('click', () => {
        emitComponentEvent(this, CATALOG_EVENT.MUSIC_ACTION, { action: 'seek-chapter', startSec: Number(b.getAttribute('data-chapter') || 0) });
      }),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-music-hub': SbcMusicHub;
  }
}

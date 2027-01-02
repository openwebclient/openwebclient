import { fetchTextWithTimeout } from '@openwebclient/primitives/http';
import { parseM3uPlaylist } from '@openwebclient/media-parsers/m3u';
import { BaseElement, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { bindLiveTvGuideEvents } from './helpers/liveTvEvents.ts';
import { LIVE_TV_GUIDE_STYLES } from './helpers/liveTvGuideStyles.ts';
import { LIVE_LABEL_KEY, resolveLiveCopy, type LiveLabelKey } from './liveCopy.ts';

/** Live TV channel descriptor displayed as a row header in `SbcLiveTvGuide`. */
export interface LiveChannelLike { id: string; title: string; streamUrl?: string; group?: string; }
/** Scheduled EPG program entry linked to a live channel by `channelId`. */
export interface LiveProgramLike { id: string; channelId: string; title: string; }
/** Active or scheduled DVR recording timer displayed in the live TV guide. */
export interface LiveTimerLike { id: string; name?: string; status?: string; }

const PUBLIC_IPTV_PLAYLISTS: ReadonlyArray<{ label: string; url: string }> = Object.freeze(
  ['Animation', 'Sports', 'News', 'Science'].map((c) => ({ label: `iptv-org · ${c}`, url: `https://iptv-org.github.io/iptv/categories/${c.toLowerCase()}.m3u` })),
);

export class SbcLiveTvGuide extends BaseElement {
  private _channels: ReadonlyArray<LiveChannelLike> = [];
  private _importedChannels: LiveChannelLike[] = [];
  private _programs: ReadonlyArray<LiveProgramLike> = [];
  private _timers: ReadonlyArray<LiveTimerLike> = [];
  private _supportsDvr = false;
  private _busyCh: string | null = null;
  private _playlistStatus = resolveLiveCopy(LIVE_LABEL_KEY.TV_STATUS_INITIAL);

  set busyChannelId(v: string | null | undefined) { const n = typeof v === 'string' && v ? v : null; if (n !== this._busyCh) { this._busyCh = n; this.render(); } }

  set channels(list: ReadonlyArray<LiveChannelLike> | null | undefined) { this._channels = Array.isArray(list) ? list : []; this.render(); }
  set programs(list: ReadonlyArray<LiveProgramLike> | null | undefined) { this._programs = Array.isArray(list) ? list : []; this.render(); }
  set timers(list: ReadonlyArray<LiveTimerLike> | null | undefined) { this._timers = Array.isArray(list) ? list : []; this.render(); }
  set supportsDvr(flag: boolean) { this._supportsDvr = Boolean(flag); this.render(); }
  connectedCallback(): void { this.render(); }

  importM3uText(rawM3u: string, sourceLabel: string): number {
    const parsed = parseM3uPlaylist(rawM3u, { maxChannels: 40, httpsOnly: true });
    this._importedChannels = parsed.map((c, idx) => ({
      id: `m3u-${idx + 1}-${c.id}`, title: c.title, streamUrl: c.streamUrl, group: c.group || sourceLabel,
    }));
    this._playlistStatus =
      parsed.length > 0
        ? `${resolveLiveCopy(LIVE_LABEL_KEY.TV_STATUS_IMPORTED_PREFIX)} ${parsed.length} ${resolveLiveCopy(LIVE_LABEL_KEY.TV_STATUS_IMPORTED_MID)} ${sourceLabel}.`
        : `${resolveLiveCopy(LIVE_LABEL_KEY.TV_STATUS_NO_STREAMS_PREFIX)} ${sourceLabel}.`;
    this.render();
    return parsed.length;
  }

  async loadM3uUrl(url: string, label?: string): Promise<void> {
    const trimmed = url.trim();
    if (!trimmed) return;
    this._playlistStatus = `${resolveLiveCopy(LIVE_LABEL_KEY.TV_STATUS_LOADING_PREFIX)} ${label || trimmed}...`;
    this.render();

    try {
      const text = await fetchTextWithTimeout(trimmed, { timeoutMs: 8000 });
      if (text === null) throw new Error('Playlist request failed');
      this.importM3uText(text, label || trimmed);
    } catch (err: unknown) {
      this._playlistStatus = `${resolveLiveCopy(LIVE_LABEL_KEY.TV_STATUS_FAILED_PREFIX)} (${err instanceof Error ? err.message : String(err)}).`;
      this.render();
    }
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const channels = [...this._channels, ...this._importedChannels];
    const programs = this._programs || [];
    const timers = this._timers || [];

    const copy = (key: LiveLabelKey): string => escapeHtml(resolveLiveCopy(key));

    root.innerHTML = `<style>${LIVE_TV_GUIDE_STYLES}</style><div class="wrap"><div class="iptv-bar"><div class="iptv-title"><strong>${copy(LIVE_LABEL_KEY.TV_TITLE)}</strong><span class="iptv-sub">${copy(LIVE_LABEL_KEY.TV_SUBTITLE)}</span></div><form id="iptv-m3u-form" class="iptv-form"><input id="iptv-m3u-url" type="text" placeholder="${copy(LIVE_LABEL_KEY.TV_URL_PLACEHOLDER)}" aria-label="${copy(LIVE_LABEL_KEY.TV_URL_ARIA)}" /><button type="submit" class="tune">${copy(LIVE_LABEL_KEY.TV_LOAD_M3U)}</button><button id="btn-m3u-file" type="button">${copy(LIVE_LABEL_KEY.TV_OPEN_M3U)}</button><input id="m3u-file-input" class="file-input" type="file" accept=".m3u,.m3u8,text/plain" /></form><div class="preset-row">${PUBLIC_IPTV_PLAYLISTS.map(
      (p) => `<button type="button" data-m3u-preset="${escapeHtml(p.url)}" data-m3u-label="${escapeHtml(p.label)}">${escapeHtml(p.label)}</button>`,
    ).join('')}</div><div class="status">${escapeHtml(this._playlistStatus)}</div></div>${channels
      .map((ch) => {
        const chProgs = programs.filter((p) => p.channelId === ch.id);
        return `<div class="row"><div class="head"><div class="ch-meta"><span class="live-pill">${copy(LIVE_LABEL_KEY.TV_LIVE_PILL)}</span><strong>${escapeHtml(ch.title)}</strong>${ch.group ? `<span class="tag-pill">${escapeHtml(ch.group)}</span>` : ''}</div><button type="button" class="tune" data-action="tune" data-channel="${escapeHtml(ch.id)}" data-stream="${escapeHtml(ch.streamUrl || '')}" data-name="${escapeHtml(ch.title)}"${this._busyCh === ch.id ? ' aria-disabled="true" aria-busy="true"' : ''}>${this._busyCh === ch.id ? copy(LIVE_LABEL_KEY.TV_TUNING) : copy(LIVE_LABEL_KEY.TV_TUNE_LIVE)}</button></div>${
          chProgs.length > 0
            ? `<div class="progs">${chProgs.map((p) => `<div class="prog"><span>${escapeHtml(p.title)}</span>${this._supportsDvr ? `<button type="button" data-action="record" data-program="${escapeHtml(p.id)}" data-channel="${escapeHtml(ch.id)}" data-name="${escapeHtml(p.title)}">${copy(LIVE_LABEL_KEY.TV_RECORD)}</button>` : ''}</div>`).join('')}</div>`
            : ''
        }</div>`;
      })
      .join('')}${timers.length > 0 ? `<div class="row"><strong>${copy(LIVE_LABEL_KEY.TV_TIMERS_HEADING)} (${timers.length})</strong>${timers.map((t) => `<div class="head"><span>${escapeHtml(t.name)} — ${escapeHtml(t.status || resolveLiveCopy(LIVE_LABEL_KEY.TV_SCHEDULED))}</span><button type="button" data-action="cancel-timer" data-timer="${escapeHtml(t.id)}" data-name="${escapeHtml(t.name)}">${copy(LIVE_LABEL_KEY.TV_CANCEL)}</button></div>`).join('')}</div>` : ''}</div>`;

    bindLiveTvGuideEvents(this, root, {
      onLoadUrl: (u, lbl) => { void this.loadM3uUrl(u, lbl); },
      onImportFileText: (text, name) => { this.importM3uText(text, name); },
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-live-tv-guide': SbcLiveTvGuide;
  }
}

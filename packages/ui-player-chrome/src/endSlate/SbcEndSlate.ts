import { END_SLATE_ACTION } from '../playerChromeEnums.ts';
import { PLAYER_CHROME_LABEL_KEY, resolvePlayerChromeCopy, type PlayerChromeLabelKey } from '../playerChromeCopy.ts';
import { PLAYER_CHROME_DATA_ATTR, PLAYER_CHROME_EVENT } from '../playerChromeProtocol.ts';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';

const copy = (key: PlayerChromeLabelKey): string => escapeHtml(resolvePlayerChromeCopy(key));

/** Title summary displayed as the finished, up-next, or recommended item in `SbcEndSlate`. */
export interface EndSlateItem {
  id: string;
  title: string;
  rating?: string;
  durationLabel?: string;
  synopsis?: string;
  [key: string]: unknown;
}

/** Post-playback end-slate configuration including countdown seconds and recommendation pagination. */
export interface EndSlateConfig {
  completedItem?: EndSlateItem | null;
  upNextItem?: EndSlateItem | null;
  countdownSec?: number;
  recommendations?: ReadonlyArray<EndSlateItem>;
  pageSize?: number;
}

export class SbcEndSlate extends BaseElement {
  private _config: EndSlateConfig = { recommendations: [], pageSize: 3 };
  private _page = 0;

  set endSlateData(val: EndSlateConfig | null | undefined) {
    this._config = { recommendations: [], pageSize: 3, ...(val || {}) };
    this._page = 0;
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const { completedItem, upNextItem, countdownSec = 0, recommendations = [], pageSize = 3 } = this._config;
    const totalPages = Math.max(1, Math.ceil(recommendations.length / pageSize));
    const safePage = Math.min(this._page, totalPages - 1);
    const pageItems = recommendations.slice(safePage * pageSize, (safePage + 1) * pageSize);

    root.innerHTML = `<style>.slate{background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:12px;padding:1.25rem;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:1rem}
.top{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.75rem}
.actions{display:flex;gap:.55rem;flex-wrap:wrap;align-items:center}
.recs{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:.65rem}
button{padding:.48rem .85rem;border-radius:8px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface-alt);color:var(--sbc-text);cursor:pointer;font-weight:700}
button:hover:not(:disabled){background:var(--sbc-surface-elevated)}
button.primary{background:var(--sbc-primary);color:var(--sbc-on-primary,#fff);border-color:transparent}
button:disabled{opacity:.45;cursor:not-allowed}
.card{text-align:start;display:grid;gap:.25rem;padding:.75rem}
.meta{color:var(--sbc-text-muted);font-size:.78rem;font-variant-numeric:tabular-nums}
</style><section class="slate" aria-label="${copy(PLAYER_CHROME_LABEL_KEY.ENDSLATE_ARIA)}"><div class="top"><div><div class="meta">${copy(PLAYER_CHROME_LABEL_KEY.ENDSLATE_FINISHED_PREFIX)} ${escapeHtml(completedItem?.title || resolvePlayerChromeCopy(PLAYER_CHROME_LABEL_KEY.ENDSLATE_PROGRAM_FALLBACK))}</div><strong>${upNextItem ? `${copy(PLAYER_CHROME_LABEL_KEY.ENDSLATE_UP_NEXT_PREFIX)} ${escapeHtml(upNextItem.title)}${countdownSec > 0 ? ` (${countdownSec}s)` : ''}` : copy(PLAYER_CHROME_LABEL_KEY.ENDSLATE_MORE_LIKE_THIS)}</strong></div><div class="actions">${upNextItem ? `<button type="button" class="primary" data-action="play-next">${copy(PLAYER_CHROME_LABEL_KEY.ENDSLATE_PLAY_NEXT)}</button>` : ''}<button type="button" data-action="replay">${copy(PLAYER_CHROME_LABEL_KEY.ENDSLATE_REPLAY)}</button><button type="button" data-action="back">${copy(PLAYER_CHROME_LABEL_KEY.ENDSLATE_BACK_HOME)}</button></div></div>${pageItems.length > 0 ? `<div class="recs">${pageItems.map((item) => `<button type="button" class="card" data-rec-id="${escapeHtml(item.id)}"><strong>${escapeHtml(item.title)}</strong><span class="meta">${escapeHtml(item.rating || resolvePlayerChromeCopy(PLAYER_CHROME_LABEL_KEY.ENDSLATE_RATING_NR))} · ${escapeHtml(item.durationLabel || '')}</span></button>`).join('')}</div>` : ''}${totalPages > 1 ? `<div class="actions"><button type="button" data-page="prev" ${safePage === 0 ? 'disabled' : ''}>${copy(PLAYER_CHROME_LABEL_KEY.ENDSLATE_PREV_PAGE)}</button><span class="meta">${copy(PLAYER_CHROME_LABEL_KEY.ENDSLATE_PAGE_PREFIX)} ${safePage + 1} / ${totalPages}</span><button type="button" data-page="next" ${safePage >= totalPages - 1 ? 'disabled' : ''}>${copy(PLAYER_CHROME_LABEL_KEY.ENDSLATE_NEXT_PAGE)}</button></div>` : ''}</section>`;

    root.querySelectorAll(`button[${PLAYER_CHROME_DATA_ATTR.ACTION}]`).forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute(PLAYER_CHROME_DATA_ATTR.ACTION);
        emitComponentEvent(this, PLAYER_CHROME_EVENT.ENDSLATE_ACTION, {
          action,
          item: action === END_SLATE_ACTION.PLAY_NEXT ? upNextItem : completedItem,
        });
      });
    });

    root.querySelectorAll(`button[${PLAYER_CHROME_DATA_ATTR.REC_ID}]`).forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute(PLAYER_CHROME_DATA_ATTR.REC_ID);
        const item = recommendations.find((r) => r.id === id) ?? null;
        emitComponentEvent(this, PLAYER_CHROME_EVENT.ENDSLATE_ACTION, { action: END_SLATE_ACTION.SELECT_SIMILAR, id, item });
      });
    });

    root.querySelectorAll(`button[${PLAYER_CHROME_DATA_ATTR.PAGE}]`).forEach((btn) => {
      btn.addEventListener('click', () => {
        const dir = btn.getAttribute(PLAYER_CHROME_DATA_ATTR.PAGE);
        this._page = dir === 'next' ? Math.min(totalPages - 1, safePage + 1) : Math.max(0, safePage - 1);
        this.render();
      });
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-end-slate': SbcEndSlate;
  }
}

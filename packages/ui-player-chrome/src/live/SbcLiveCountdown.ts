import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { formatTimecode } from '@openwebclient/primitives/timecode';
import { LIVE_EVENT_PHASE, type LiveEventPhase } from '../playerChromeEnums.ts';
import { PLAYER_CHROME_DATA_ATTR, PLAYER_CHROME_EVENT } from '../playerChromeProtocol.ts';
import { LIVE_LABEL_KEY, resolveLiveCopy, type LiveLabelKey } from './liveCopy.ts';

/** Scheduled live broadcast window defined by ISO-8601 start and optional end timestamps. */
export interface LiveEventInfo {
  id: string;
  title: string;
  startsAtIso: string;
  endsAtIso?: string;
  description?: string;
}

export const computeLiveEventStatus = (
  eventInfo: LiveEventInfo | null | undefined,
  nowMs = Date.now(),
): { phase: LiveEventPhase; remainingSec: number } => {
  if (!eventInfo?.startsAtIso) return { phase: LIVE_EVENT_PHASE.LIVE, remainingSec: 0 };
  const startMs = Date.parse(eventInfo.startsAtIso);
  const endMs = eventInfo.endsAtIso ? Date.parse(eventInfo.endsAtIso) : Infinity;
  if (Number.isFinite(endMs) && nowMs >= endMs) {
    return { phase: LIVE_EVENT_PHASE.ENDED, remainingSec: 0 };
  }
  if (Number.isFinite(startMs) && nowMs < startMs) {
    return { phase: LIVE_EVENT_PHASE.UPCOMING, remainingSec: Math.ceil((startMs - nowMs) / 1000) };
  }
  return { phase: LIVE_EVENT_PHASE.LIVE, remainingSec: 0 };
};

export class SbcLiveCountdown extends BaseElement {
  private _eventInfo: LiveEventInfo | null = null;
  private _nowMs: number | null = null;
  private _emittedPhase: string | null = null;

  set eventInfo(val: LiveEventInfo | null | undefined) {
    this._eventInfo = val || null;
    this._emittedPhase = null;
    this.render();
  }

  set currentTimeMs(ms: number | null | undefined) {
    this._nowMs = typeof ms === 'number' ? ms : null;
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const ev = this._eventInfo;
    if (!ev) {
      root.innerHTML = '';
      return;
    }

    const status = computeLiveEventStatus(ev, this._nowMs ?? Date.now());
    if (status.phase === LIVE_EVENT_PHASE.LIVE && this._emittedPhase !== LIVE_EVENT_PHASE.LIVE) {
      this._emittedPhase = LIVE_EVENT_PHASE.LIVE;
      emitComponentEvent(this, PLAYER_CHROME_EVENT.LIVE_READY, { event: ev });
    } else if (status.phase === LIVE_EVENT_PHASE.ENDED && this._emittedPhase !== LIVE_EVENT_PHASE.ENDED) {
      this._emittedPhase = LIVE_EVENT_PHASE.ENDED;
      emitComponentEvent(this, PLAYER_CHROME_EVENT.LIVE_ENDED, { event: ev });
    }

    const copy = (key: LiveLabelKey): string => escapeHtml(resolveLiveCopy(key));
    const badge =
      status.phase === LIVE_EVENT_PHASE.UPCOMING
        ? `${copy(LIVE_LABEL_KEY.COUNTDOWN_STARTS_IN_PREFIX)} ${formatTimecode(status.remainingSec)}`
        : status.phase === LIVE_EVENT_PHASE.LIVE
          ? copy(LIVE_LABEL_KEY.COUNTDOWN_LIVE_NOW)
          : copy(LIVE_LABEL_KEY.COUNTDOWN_ENDED);

    root.innerHTML = `<style>.box{background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:12px;padding:1.4rem;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:.7rem;max-width:560px}
.badge{display:inline-block;width:fit-content;padding:.25rem .6rem;border-radius:999px;font:700 .78rem var(--sbc-font-mono,monospace);font-variant-numeric:tabular-nums;background:${status.phase === LIVE_EVENT_PHASE.LIVE ? 'var(--sbc-danger,#e50914)' : 'var(--sbc-surface-alt)'};color:var(--sbc-on-primary,#fff)}
.meta{color:var(--sbc-text-muted);font-size:.85rem;margin:0}h3{margin:0}
.actions{display:flex;gap:.55rem}
button{padding:.48rem .85rem;border-radius:8px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface-alt);color:var(--sbc-text);cursor:pointer;font-weight:700}
button.primary{background:var(--sbc-primary);color:var(--sbc-on-primary,#fff);border-color:transparent}
</style><section class="box" role="status"><span class="badge">${escapeHtml(badge)}</span><h3>${escapeHtml(ev.title)}</h3>${ev.description ? `<p class="meta">${escapeHtml(ev.description)}</p>` : ''}<div class="actions">${status.phase === LIVE_EVENT_PHASE.LIVE ? `<button type="button" class="primary" data-action="tune">${copy(LIVE_LABEL_KEY.COUNTDOWN_WATCH_LIVE)}</button>` : ''}<button type="button" data-action="back">${copy(LIVE_LABEL_KEY.COUNTDOWN_BACK_TO_GUIDE)}</button></div></section>`;

    root.querySelectorAll(`button[${PLAYER_CHROME_DATA_ATTR.ACTION}]`).forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, PLAYER_CHROME_EVENT.LIVE_COUNTDOWN_ACTION, {
          action: btn.getAttribute(PLAYER_CHROME_DATA_ATTR.ACTION),
          event: ev,
        });
      });
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-live-countdown': SbcLiveCountdown;
  }
}

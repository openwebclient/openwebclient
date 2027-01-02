import { PLAY_METHOD } from '@openwebclient/data-types/player';
import { BaseElement, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { SBC_DESIGN_TOKENS } from '@openwebclient/ui-kit/tokens';
import { PLAYER_CHROME_LABEL_KEY, resolvePlayerChromeCopy, type PlayerChromeLabelKey } from './playerChromeCopy.ts';

const copy = (key: PlayerChromeLabelKey): string => escapeHtml(resolvePlayerChromeCopy(key));

/** Real-time playback, codec, and transcode-reason diagnostics rendered in `SbcQosHud`. */
export interface QosHudMetrics {
  playMethod?: string;
  transcodeReasons?: ReadonlyArray<string>;
  container?: string;
  videoCodec?: string;
  audioCodec?: string;
  subtitleRenderer?: string;
  bitrateKbps?: number;
  bufferSec?: number;
  droppedFrames?: number;
  stalls?: number;
}

const resolveMethodColor = (playMethod: string): string => {
  const lowered = playMethod.toLowerCase();
  if (lowered.includes('transcode')) return 'var(--sbc-warn,#f59e0b)';
  if (lowered.includes('stream')) return 'var(--sbc-accent,#38bdf8)';

  return 'var(--sbc-success,#22c55e)';
};

export class SbcQosHud extends BaseElement {
  private _metrics: QosHudMetrics = {};

  set metrics(val: QosHudMetrics | null | undefined) {
    this._metrics = val ?? {};
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    const m = this._metrics;
    const playMethod = m.playMethod || PLAY_METHOD.DIRECT_PLAY;
    const methodColor = resolveMethodColor(playMethod);
    const codecSummary = [m.container, m.videoCodec, m.audioCodec].filter(Boolean).join(' / ');
    const reasons = Array.isArray(m.transcodeReasons) ? m.transcodeReasons.filter(Boolean) : [];

    const codecHtml = codecSummary
      ? `<span>${copy(PLAYER_CHROME_LABEL_KEY.QOS_CODECS)} <strong>${escapeHtml(codecSummary)}</strong></span>`
      : '';
    const subtitleHtml = m.subtitleRenderer
      ? `<span>${copy(PLAYER_CHROME_LABEL_KEY.QOS_SUBS)} <strong>${escapeHtml(m.subtitleRenderer)}</strong></span>`
      : '';
    const reasonHtml = reasons.length > 0
      ? `<span class="reason">${copy(PLAYER_CHROME_LABEL_KEY.QOS_WHY_TRANSCODING)} <strong>${escapeHtml(reasons.join(', '))}</strong></span>`
      : '';

    root.innerHTML = `
      <style>
        .hud {
          display: flex; flex-wrap: wrap; align-items: center; gap: 0.65rem; background: rgba(2,6,23,0.88);
          border: 1px solid ${SBC_DESIGN_TOKENS.border}; border-radius: ${SBC_DESIGN_TOKENS.radiusSm}; padding: 0.4rem 0.7rem;
          color: ${SBC_DESIGN_TOKENS.textMuted}; font: 500 0.74rem/1.3 ${SBC_DESIGN_TOKENS.fontMono};
        }
        strong { color: ${SBC_DESIGN_TOKENS.text}; }
        .pill {
          display: inline-block; padding: 0.08rem 0.42rem; border-radius: 999px;
          background: rgba(15,23,42,0.9); border: 1px solid ${methodColor}; color: ${methodColor}; font-weight: 700;
        }
        .reason strong { color: var(--sbc-warn,#fbbf24); }
      </style>
      <div class="hud" role="status" aria-label="${copy(PLAYER_CHROME_LABEL_KEY.QOS_HUD_ARIA)}">
        <span>${copy(PLAYER_CHROME_LABEL_KEY.QOS_METHOD)} <span class="pill">${escapeHtml(playMethod)}</span></span>
        ${codecHtml}
        ${subtitleHtml}
        <span>${copy(PLAYER_CHROME_LABEL_KEY.QOS_BITRATE)} <strong>${Math.round(m.bitrateKbps ?? 0)} kbps</strong></span>
        <span>${copy(PLAYER_CHROME_LABEL_KEY.QOS_BUFFER)} <strong>${(m.bufferSec ?? 0).toFixed(1)}s</strong></span>
        <span>${copy(PLAYER_CHROME_LABEL_KEY.QOS_DROPPED)} <strong>${m.droppedFrames ?? 0}</strong></span>
        <span>${copy(PLAYER_CHROME_LABEL_KEY.QOS_STALLS)} <strong>${m.stalls ?? 0}</strong></span>
        ${reasonHtml}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-qos-hud': SbcQosHud;
  }
}

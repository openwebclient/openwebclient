import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { PLAYER_CHROME_LABEL_KEY, resolvePlayerChromeCopy, type PlayerChromeLabelKey } from '../playerChromeCopy.ts';
import { PLAYER_CHROME_DATA_ATTR, PLAYER_CHROME_EVENT } from '../playerChromeProtocol.ts';

const copy = (key: PlayerChromeLabelKey): string => escapeHtml(resolvePlayerChromeCopy(key));

/** Remote cast capability flag, active session ID, and discovered companion targets. */
export interface CastPickerState {
  supported: boolean;
  selectedSessionId?: string | null;
  sessions?: ReadonlyArray<{ id: string; deviceName?: string; nowPlaying?: string | null; [key: string]: unknown }>;
}

export class SbcCastPicker extends BaseElement {
  private _state: CastPickerState = { supported: false, selectedSessionId: null, sessions: [] };

  set castState(val: CastPickerState | null | undefined) {
    this._state = val || { supported: false, selectedSessionId: null, sessions: [] };
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const st = this._state || { supported: false, sessions: [] };

    root.innerHTML = `<style>.box{background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:12px;padding:1rem;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:.6rem}
.row{display:flex;gap:.5rem;flex-wrap:wrap}
button{padding:.45rem .75rem;border-radius:8px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface-alt);color:var(--sbc-text);cursor:pointer;font-weight:600}
button.active{border-color:var(--sbc-primary);background:rgba(229,9,20,.18)}
.muted{color:var(--sbc-text-muted);font-size:.85rem}
</style><div class="box"><strong>${copy(PLAYER_CHROME_LABEL_KEY.CAST_TITLE)}</strong>${!st.supported ? `<div class="muted">${copy(PLAYER_CHROME_LABEL_KEY.CAST_UNSUPPORTED)}</div>` : `<div class="row">${(st.sessions || []).map((s) => `<button type="button" class="${s.id === st.selectedSessionId ? 'active' : ''}" data-session="${escapeHtml(s.id)}">${escapeHtml(s.deviceName)}${s.nowPlaying ? ` [${copy(PLAYER_CHROME_LABEL_KEY.CAST_PLAYING_PREFIX)} ${escapeHtml(s.nowPlaying)}]` : ''}</button>`).join('')}</div>${st.selectedSessionId ? `<div class="row"><button type="button" data-cmd="Play">${copy(PLAYER_CHROME_LABEL_KEY.CAST_REMOTE_PLAY)}</button><button type="button" data-cmd="Pause">${copy(PLAYER_CHROME_LABEL_KEY.CAST_REMOTE_PAUSE)}</button><button type="button" data-cmd="Stop">${copy(PLAYER_CHROME_LABEL_KEY.CAST_REMOTE_STOP)}</button></div>` : ''}`}</div>`;

    root.querySelectorAll('button[data-session]').forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, PLAYER_CHROME_EVENT.CAST_ACTION, {
          action: 'select',
          sessionId: btn.getAttribute('data-session'),
        });
      });
    });

    root.querySelectorAll(`button[${PLAYER_CHROME_DATA_ATTR.CMD}]`).forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, PLAYER_CHROME_EVENT.CAST_ACTION, {
          action: 'command',
          sessionId: st.selectedSessionId,
          command: btn.getAttribute(PLAYER_CHROME_DATA_ATTR.CMD),
        });
      });
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-cast-picker': SbcCastPicker;
  }
}

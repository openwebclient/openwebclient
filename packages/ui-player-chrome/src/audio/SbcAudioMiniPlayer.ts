import type { AudioQueueState } from '@openwebclient/data-types/player';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { PLAYER_CHROME_LABEL_KEY, resolvePlayerChromeCopy, type PlayerChromeLabelKey } from '../playerChromeCopy.ts';
import { PLAYER_CHROME_DATA_ATTR, PLAYER_CHROME_EVENT } from '../playerChromeProtocol.ts';

const copy = (key: PlayerChromeLabelKey): string => escapeHtml(resolvePlayerChromeCopy(key));

export class SbcAudioMiniPlayer extends BaseElement {
  private _state: Partial<AudioQueueState> = {
    currentTrack: null,
    playing: false,
    shuffle: false,
    repeat: 'off',
  };

  set queueState(val: Partial<AudioQueueState> | null | undefined) {
    this._state = val || { currentTrack: null, playing: false, shuffle: false, repeat: 'off' };
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const st = this._state || {};
    if (!st.currentTrack) {
      root.innerHTML = '';
      return;
    }

    root.innerHTML = `<style>.bar{background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:10px;padding:.65rem .9rem;display:flex;justify-content:space-between;align-items:center;gap:.75rem;flex-wrap:wrap;font-family:var(--sbc-font-sans);color:var(--sbc-text)}
.sub{color:var(--sbc-text-muted);font-size:.78rem}
.controls{display:flex;gap:.4rem}
button{padding:.35rem .6rem;border-radius:6px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface-alt);color:var(--sbc-text);cursor:pointer;font-size:.8rem;font-weight:600}
</style><div class="bar"><div><strong>${escapeHtml(st.currentTrack.title)}</strong><div class="sub">${escapeHtml(st.currentTrack.artist || resolvePlayerChromeCopy(PLAYER_CHROME_LABEL_KEY.AUDIO_ARTIST_FALLBACK))}</div></div><div class="controls"><button type="button" data-cmd="prev">${copy(PLAYER_CHROME_LABEL_KEY.AUDIO_PREV)}</button><button type="button" data-cmd="toggle-play">${copy(st.playing ? PLAYER_CHROME_LABEL_KEY.AUDIO_PAUSE : PLAYER_CHROME_LABEL_KEY.AUDIO_PLAY)}</button><button type="button" data-cmd="next">${copy(PLAYER_CHROME_LABEL_KEY.AUDIO_NEXT)}</button><button type="button" data-cmd="shuffle">${copy(PLAYER_CHROME_LABEL_KEY.AUDIO_SHUFFLE)} ${copy(st.shuffle ? PLAYER_CHROME_LABEL_KEY.AUDIO_ON : PLAYER_CHROME_LABEL_KEY.AUDIO_OFF)}</button><button type="button" data-cmd="repeat">${copy(PLAYER_CHROME_LABEL_KEY.AUDIO_REPEAT)} ${escapeHtml(st.repeat || 'off')}</button></div></div>`;

    root.querySelectorAll(`button[${PLAYER_CHROME_DATA_ATTR.CMD}]`).forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, PLAYER_CHROME_EVENT.AUDIO_ACTION, { command: btn.getAttribute(PLAYER_CHROME_DATA_ATTR.CMD) });
      });
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-audio-mini-player': SbcAudioMiniPlayer;
  }
}

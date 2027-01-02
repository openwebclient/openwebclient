import type { SyncPlayGroup } from '@openwebclient/media-syncplay/syncplay';
import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { PLAYER_CHROME_DATA_ATTR, PLAYER_CHROME_EVENT } from '../playerChromeProtocol.ts';
import { LIVE_LABEL_KEY, resolveLiveCopy, type LiveLabelKey } from './liveCopy.ts';

/** SyncPlay support flag, active room, and joinable watch-party list for `SbcSyncPlayPanel`. */
export interface SyncPlayPanelState {
  supported: boolean;
  activeGroup?: SyncPlayGroup | null;
  groups?: ReadonlyArray<SyncPlayGroup>;
}

export class SbcSyncPlayPanel extends BaseElement {
  private _state: SyncPlayPanelState = { supported: false, activeGroup: null, groups: [] };

  set syncState(val: SyncPlayPanelState | null | undefined) {
    this._state = val || { supported: false, activeGroup: null, groups: [] };
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const st = this._state || { supported: false, activeGroup: null, groups: [] };
    const copy = (key: LiveLabelKey): string => escapeHtml(resolveLiveCopy(key));

    const body = !st.supported
      ? `<div class="muted">${copy(LIVE_LABEL_KEY.SYNCPLAY_UNSUPPORTED)}</div>`
      : st.activeGroup
        ? `
          <div>${copy(LIVE_LABEL_KEY.SYNCPLAY_ACTIVE_ROOM_PREFIX)} <strong>${escapeHtml(st.activeGroup.name)}</strong> (${escapeHtml(st.activeGroup.state)} @ ${st.activeGroup.positionSec || 0}s)</div>
          <div class="muted">${copy(LIVE_LABEL_KEY.SYNCPLAY_MEMBERS_PREFIX)} ${escapeHtml((st.activeGroup.members || []).join(', '))}</div>
          <div class="row">
            <button type="button" class="primary" data-action="play">${copy(LIVE_LABEL_KEY.SYNCPLAY_PLAY)}</button>
            <button type="button" class="primary" data-action="pause">${copy(LIVE_LABEL_KEY.SYNCPLAY_PAUSE)}</button>
            <button type="button" data-action="leave">${copy(LIVE_LABEL_KEY.SYNCPLAY_LEAVE)}</button>
          </div>`
        : `
          <div class="row"><button type="button" class="primary" data-action="create">${copy(LIVE_LABEL_KEY.SYNCPLAY_CREATE)}</button></div>
          <div class="row">
            ${(st.groups || [])
              .map((g) => `<button type="button" data-action="join" data-group="${escapeHtml(g.id)}">${copy(LIVE_LABEL_KEY.SYNCPLAY_JOIN_PREFIX)} "${escapeHtml(g.name)}" (${(g.members || []).length})</button>`)
              .join('')}
          </div>`;

    root.innerHTML = `<style>.box{background:var(--sbc-surface);border:1px solid var(--sbc-border);border-radius:12px;padding:1rem;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:.7rem}
.row{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center}
button{padding:.45rem .75rem;border-radius:8px;border:1px solid var(--sbc-border-strong);background:var(--sbc-surface-alt);color:var(--sbc-text);cursor:pointer;font-weight:700}
button.primary{background:var(--sbc-primary);color:var(--sbc-on-primary,#fff);border-color:transparent}
.muted{color:var(--sbc-text-muted);font-size:.85rem}
</style><div class="box"><strong>${copy(LIVE_LABEL_KEY.SYNCPLAY_TITLE)}</strong>${body}</div>`;

    root.querySelectorAll(`button[${PLAYER_CHROME_DATA_ATTR.ACTION}]`).forEach((btn) => {
      btn.addEventListener('click', () => {
        emitComponentEvent(this, PLAYER_CHROME_EVENT.SYNCPLAY_ACTION, {
          action: btn.getAttribute(PLAYER_CHROME_DATA_ATTR.ACTION),
          groupId: btn.getAttribute('data-group'),
        });
      });
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-syncplay-panel': SbcSyncPlayPanel;
  }
}

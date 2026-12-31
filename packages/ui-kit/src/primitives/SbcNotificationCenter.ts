import { UI_KIT_EVENTS } from '../uiKitConstants.ts';
import {
  BaseElement,
  emitComponentEvent,
  ensureShadowRoot,
  escapeHtml,
} from '../domUtils.ts';

/** Default time in milliseconds before a toast auto-dismisses. */
export const DEFAULT_NOTIFICATION_AUTO_DISMISS_MS = 5000;
/** Attribute configuring the auto-dismiss timeout in milliseconds; `0` disables it. */
export const NOTIFICATION_AUTO_DISMISS_ATTR = 'auto-dismiss-ms';

/** Dismissible toast notification entry displayed by `SbcNotificationCenter`. */
export interface NotificationItem {
  id: string;
  message?: string;
}

const normalizeAutoDismissMs = (raw: string | null): number | null => {
  if (raw === null || raw.trim() === '') return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? Math.max(0, Math.floor(parsed)) : null;
};

export class SbcNotificationCenter extends BaseElement {
  static get observedAttributes(): string[] {
    return [NOTIFICATION_AUTO_DISMISS_ATTR];
  }

  private _list: ReadonlyArray<NotificationItem> = [];
  private readonly _timers = new Map<string, ReturnType<typeof setTimeout>>();

  /** Auto-dismiss delay in milliseconds; reflects `auto-dismiss-ms` with the shared constant default. */
  get autoDismissMs(): number {
    return normalizeAutoDismissMs(this.getAttribute(NOTIFICATION_AUTO_DISMISS_ATTR)) ?? DEFAULT_NOTIFICATION_AUTO_DISMISS_MS;
  }

  set autoDismissMs(value: number) {
    if (!Number.isFinite(value)) return;
    this.setAttribute(NOTIFICATION_AUTO_DISMISS_ATTR, String(Math.max(0, Math.floor(value))));
  }

  set notifications(list: ReadonlyArray<NotificationItem> | null | undefined) {
    this._list = Array.isArray(list) ? list : [];
    this.syncAutoDismissTimers();
    this.render();
  }

  attributeChangedCallback(name: string): void {
    if (name === NOTIFICATION_AUTO_DISMISS_ATTR) {
      this.clearAutoDismissTimers();
      this.syncAutoDismissTimers();
    }
  }

  connectedCallback(): void {
    this.syncAutoDismissTimers();
    this.render();
  }

  override disconnectedCallback(): void {
    this.clearAutoDismissTimers();
    super.disconnectedCallback();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const list = this._list || [];

    root.innerHTML = `<style>@keyframes tIn{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}
:host{position:fixed;inset-block-end:var(--sbc-toast-bottom,20px);inset-inline-end:var(--sbc-toast-end,20px);width:min(400px,calc(100vw - 32px));z-index:var(--sbc-z-toast,80);pointer-events:none}
.stack{display:flex;flex-direction:column;gap:.45rem;font-family:var(--sbc-font-sans,system-ui,sans-serif)}
.toast{pointer-events:auto;background:var(--sbc-surface-glass,rgba(20,22,29,.92));backdrop-filter:blur(18px) saturate(140%);border:1px solid var(--sbc-border-strong,rgba(255,255,255,.14));border-inline-start:3px solid var(--sbc-primary,#e50914);color:var(--sbc-text,#f5f7fa);padding:.62rem .88rem;border-radius:var(--sbc-radius-md,10px);font-size:.84rem;display:flex;justify-content:space-between;align-items:center;gap:.8rem;box-shadow:var(--sbc-card-shadow,0 14px 34px rgba(0,0,0,.62));animation:tIn 180ms var(--sbc-ease-spring,ease)}
.toast span{flex:1 1 auto;min-width:0;overflow-wrap:break-word}
button{flex-shrink:0;white-space:nowrap;background:var(--sbc-tint-subtle, rgba(255,255,255,.06));border:1px solid var(--sbc-border,rgba(255,255,255,.1));border-radius:6px;padding:.24rem .55rem;color:var(--sbc-text-secondary,#cbd2dc);font:600 .74rem/1.2 inherit;cursor:pointer}
button:hover{background:var(--sbc-tint-hover, rgba(255,255,255,.14));color:#fff}
</style><div class="stack" role="status" aria-live="polite">${list.map((n) => `<div class="toast"><span>${escapeHtml(n.message)}</span><button type="button" data-id="${escapeHtml(n.id)}">Dismiss</button></div>`).join('')}</div>`;

    root.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        if (id) this.clearTimer(id);
        emitComponentEvent(this, UI_KIT_EVENTS.DISMISS_NOTIFICATION, { id });
      });
    });
  }

  private clearTimer(id: string): void {
    const timer = this._timers.get(id);
    if (timer === undefined) return;
    clearTimeout(timer);
    this._timers.delete(id);
  }

  private clearAutoDismissTimers(): void {
    for (const timer of this._timers.values()) clearTimeout(timer);
    this._timers.clear();
  }

  private dismissItem(id: string): void {
    const present = this._list.some((entry) => entry.id === id);
    if (!present) return;

    this._list = this._list.filter((entry) => entry.id !== id);
    this.render();
    emitComponentEvent(this, UI_KIT_EVENTS.DISMISS_NOTIFICATION, { id });
  }

  private syncAutoDismissTimers(): void {
    const activeIds = new Set(this._list.map((item) => item.id));
    for (const id of Array.from(this._timers.keys())) {
      if (!activeIds.has(id)) this.clearTimer(id);
    }

    const delay = this.autoDismissMs;
    if (delay <= 0) {
      this.clearAutoDismissTimers();
      return;
    }

    for (const item of this._list) {
      if (this._timers.has(item.id)) continue;

      const timer = setTimeout(() => {
        this._timers.delete(item.id);
        this.dismissItem(item.id);
      }, delay);
      this._timers.set(item.id, timer);
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-notification-center': SbcNotificationCenter;
  }
}

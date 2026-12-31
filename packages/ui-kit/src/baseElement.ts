import { UI_KIT_EVENTS } from './uiKitConstants.ts';
import { adoptSharedStyles } from './adoptSharedStyles.ts';
import { clearMediaElementNode } from './domGuards.ts';
import { emitComponentEvent } from './htmlHelpers.ts';
import { bindComponentKillSwitch } from './killSwitch.ts';
import { resolveNativeHtmlElementBase } from './platform/index.ts';
import { SBC_INTERACTIVE_CSS } from './tokens.ts';

const NativeHtmlElement = /*#__PURE__*/ resolveNativeHtmlElementBase();

/** Live residency counters tracking mounted vs. reclaimed `BaseElement` instances. */
export interface ComponentMemoryStats {
  readonly mountedCount: number;
  readonly totalMounts: number;
  readonly totalUnmounts: number;
}

const memoryCounters = { mountedCount: 0, totalMounts: 0, totalUnmounts: 0 };

/** Returns immutable residency counters for active and reclaimed `BaseElement` instances. */
export const getComponentMemoryStats = (): ComponentMemoryStats => {
  return Object.freeze({ ...memoryCounters });
};

/** Resets `BaseElement` residency counters (for unit test isolation). */
export const resetComponentMemoryStats = (): void => {
  memoryCounters.mountedCount = 0;
  memoryCounters.totalMounts = 0;
  memoryCounters.totalUnmounts = 0;
};

/**
 * Base Custom Element inherited by all `<sbc-*>` components enforcing deterministic
 * teardown, live feature-flag kill-switches, and zero-leak media cleanup.
 */
export class BaseElement extends NativeHtmlElement {
  static killSwitchKey?: string;
  private _sbcCleanups: Array<() => void> = [];
  private _sbcAbort: AbortController | null = null;
  private _sbcMounted = false;
  private _sbcKilled = false;

  protected registerCleanup(fn: () => void): void { this._sbcCleanups.push(fn); }
  protected registerObserver(observer: { disconnect(): void }): void { this.registerCleanup(() => observer.disconnect()); }
  protected registerTimer(timerId: ReturnType<typeof setTimeout>): void { this.registerCleanup(() => clearTimeout(timerId)); }

  protected getCleanupSignal(): AbortSignal | undefined {
    if (typeof AbortController !== 'function') return undefined;
    if (!this._sbcAbort || this._sbcAbort.signal.aborted) this._sbcAbort = new AbortController();
    return this._sbcAbort.signal;
  }

  /** Returns the active kill-switch flag key from `kill-switch-key` attribute or static `killSwitchKey`. */
  getKillSwitchKey(): string | null {
    const attrKey = typeof this.getAttribute === 'function' ? this.getAttribute('kill-switch-key') : null;
    const ctorKey: unknown = Reflect.get(this.constructor, 'killSwitchKey');
    const resolved = attrKey || (typeof ctorKey === 'string' ? ctorKey : '');
    return resolved.trim() || null;
  }

  /** Returns true when this component is currently suppressed by a live remote kill-switch. */
  isKilled(): boolean { return this._sbcKilled; }

  /** Optional subclass hook invoked whenever a live kill-switch toggles this component. */
  protected onKillSwitchChange(_killed: boolean): void {}

  private _applyKillSwitchState(killed: boolean, key: string): void {
    this._sbcKilled = killed;
    try { this.hidden = killed; } catch (err) { this._sbcKilled = Boolean(err) && killed; }
    if (typeof this.setAttribute === 'function' && typeof this.removeAttribute === 'function') {
      if (killed) this.setAttribute('data-killed', 'true');
      else this.removeAttribute('data-killed');
    }

    if (killed) {
      this.teardownMediaElements();
      emitComponentEvent(this, UI_KIT_EVENTS.COMPONENT_KILLED, { key });
    }
    this.onKillSwitchChange(killed);
  }

  /** Idempotently marks this element active in live residency counters and binds any kill-switch. */
  markMounted(): void {
    if (this._sbcMounted) return;
    this._sbcMounted = true;
    memoryCounters.mountedCount += 1;
    memoryCounters.totalMounts += 1;

    const key = this.getKillSwitchKey();
    if (key) {
      this.registerCleanup(bindComponentKillSwitch(key, (killed) => this._applyKillSwitchState(killed, key)));
    }
  }

  protected teardownMediaElements(): void {
    const root = this.shadowRoot;
    if (!root || typeof root.querySelectorAll !== 'function') return;

    root.querySelectorAll('video, audio').forEach((node) => {
      try { clearMediaElementNode(node); } catch (err) { if (!err) return; }
    });

    root.querySelectorAll('img').forEach((node) => {
      try {
        if ((node.tagName || '').toUpperCase() !== 'IMG') return;
        node.removeAttribute?.('src');
        node.removeAttribute?.('srcset');
      } catch (err) {
        if (!err) return;
      }
    });
  }

  disconnectedCallback(): void {
    if (this._sbcMounted) {
      this._sbcMounted = false;
      memoryCounters.mountedCount = Math.max(0, memoryCounters.mountedCount - 1);
      memoryCounters.totalUnmounts += 1;
    }

    if (this._sbcAbort) { this._sbcAbort.abort(); this._sbcAbort = null; }
    while (this._sbcCleanups.length > 0) {
      try { this._sbcCleanups.pop()?.(); } catch (err) { if (!err) break; }
    }

    this.teardownMediaElements();
    if (this.shadowRoot && typeof this.shadowRoot.innerHTML === 'string') this.shadowRoot.innerHTML = '';
  }
}

/** Attaches or returns an open ShadowRoot for a host element, marking `BaseElement` mounts. */
export const ensureShadowRoot = (host: HTMLElement | null | undefined): ShadowRoot | null => {
  if (!host || typeof host.attachShadow !== 'function') return null;
  if (host instanceof BaseElement) host.markMounted();
  const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
  adoptSharedStyles(root, 'sbc-interactive', SBC_INTERACTIVE_CSS);
  return root;
};

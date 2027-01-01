import { isAccountActionKind, type AccountMenuContract } from '@openwebclient/data-types/account';
import { BaseElement, emitComponentEvent, ensureShadowRoot, isKeyboardEventLike } from '@openwebclient/ui-kit/dom-utils';
import { captureVisibleFocusTarget, restoreFocusSafely, type FocusableTarget } from '../stepFlow/stepFlowDom.ts';
import { renderAccountMenuMarkup } from './accountMenuDom.ts';
import {
  ACCOUNT_MENU_ATTR,
  ACCOUNT_MENU_CLOSE_REASON,
  ACCOUNT_MENU_EVENT,
  type AccountMenuActionDetail,
  type AccountMenuCloseReason,
} from './accountMenuEvents.ts';

/** Compact capability-projected account popover (`<sbc-account-menu>`). */
export class SbcAccountMenu extends BaseElement {
  private _contract: AccountMenuContract | null = null;
  private _open = false;
  private _previousFocus: FocusableTarget | null = null;

  static get observedAttributes(): string[] {
    return [ACCOUNT_MENU_ATTR.OPEN];
  }

  get contract(): AccountMenuContract | null {
    return this._contract;
  }

  set contract(value: AccountMenuContract | null | undefined) {
    this._contract = value ?? null;
    this.render();
  }

  get open(): boolean {
    return this._open;
  }

  set open(value: boolean) {
    const next = Boolean(value);
    if (this._open === next) return;
    if (next) this._previousFocus = captureVisibleFocusTarget(this);
    this._open = next;
    this.toggleAttribute?.(ACCOUNT_MENU_ATTR.OPEN, next);
    this.render();
  }

  close(reason: AccountMenuCloseReason = ACCOUNT_MENU_CLOSE_REASON.ACTION): void {
    if (!this._open) return;
    this._open = false;
    this.toggleAttribute?.(ACCOUNT_MENU_ATTR.OPEN, false);
    this.render();

    if (reason === ACCOUNT_MENU_CLOSE_REASON.ESCAPE) {
      restoreFocusSafely(this._previousFocus, this);
    } else if (typeof document !== 'undefined' && document.activeElement === this) {
      this._previousFocus = null;
      restoreFocusSafely(null, this);
    }

    this._previousFocus = null;
    emitComponentEvent(this, ACCOUNT_MENU_EVENT.CLOSE, { reason });
  }

  connectedCallback(): void {
    this._open = this.hasAttribute?.(ACCOUNT_MENU_ATTR.OPEN) ?? false;

    if (typeof document !== 'undefined') {
      const onKeyDown = (ev: Event): void => {
        if (this._open && isKeyboardEventLike(ev) && ev.key === 'Escape') {
          ev.preventDefault?.();
          this.close(ACCOUNT_MENU_CLOSE_REASON.ESCAPE);
        }
      };

      const onDocClick = (ev: Event): void => {
        if (!this._open) return;
        const path = typeof ev.composedPath === 'function' ? ev.composedPath() : [];
        if (path.includes(this) || ev.target === this) return;
        this.close(ACCOUNT_MENU_CLOSE_REASON.OUTSIDE);
      };

      document.addEventListener('keydown', onKeyDown);
      document.addEventListener('click', onDocClick);

      this.registerCleanup(() => {
        document.removeEventListener('keydown', onKeyDown);
        document.removeEventListener('click', onDocClick);
      });
    }

    this.render();
  }

  attributeChangedCallback(name: string): void {
    if (name === ACCOUNT_MENU_ATTR.OPEN) {
      this._open = this.hasAttribute?.(ACCOUNT_MENU_ATTR.OPEN) ?? false;
      this.render();
    }
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    root.innerHTML = renderAccountMenuMarkup(this._open ? this._contract : null);

    root.querySelectorAll('button[data-account-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rawKind = btn.getAttribute('data-account-action');
        if (!isAccountActionKind(rawKind)) return;

        const targetPath = btn.getAttribute('data-target-path') ?? undefined;
        const profileId = btn.getAttribute('data-profile-id') ?? undefined;

        const detail: AccountMenuActionDetail = {
          kind: rawKind,
          ...(targetPath ? { targetPath } : {}),
          ...(profileId ? { profileId } : {}),
        };

        this.close(ACCOUNT_MENU_CLOSE_REASON.ACTION);
        emitComponentEvent(this, ACCOUNT_MENU_EVENT.ACTION, { ...detail });
      });
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-account-menu': SbcAccountMenu;
  }
}

import { isKeyboardEventLike } from './domGuards.ts';
import { groupShortcutsByCategory, prefersReducedMotion, renderShortcutOverlayHtml } from './overlayHtml.ts';
import type {
  ShortcutBinding, ShortcutOverlayContainerLike, ShortcutOverlayOptions, ShortcutTargetLike,
} from './types.ts';

export { groupShortcutsByCategory, prefersReducedMotion, renderShortcutOverlayHtml };

/** Accessible keyboard shortcut help overlay controller with reduced-motion and Escape support. */
export class ShortcutOverlayController {
  private opened = false;
  private destroyed = false;
  private closeButton: ShortcutTargetLike | null = null;
  private readonly container: ShortcutOverlayContainerLike | null;
  private readonly escapeTarget: ShortcutTargetLike | null;
  private readonly getBindingsFn: () => ReadonlyArray<ShortcutBinding>;
  private readonly matchMediaFn: ((query: string) => { matches: boolean }) | undefined;
  private readonly onToggle: ((open: boolean) => void) | undefined;

  private readonly onEscapeKeyDown = (ev: Event): void => {
    if (!this.opened || !isKeyboardEventLike(ev) || ev.key !== 'Escape') return;
    ev.preventDefault?.();
    ev.stopPropagation?.();
    this.close();
  };
  private readonly onCloseClick = (): void => { this.close(); };

  /** Creates a `ShortcutOverlayController`, initializes closed ARIA state, and binds Escape. */
  constructor(options: ShortcutOverlayOptions = {}) {
    this.container = options.container ?? null;
    this.escapeTarget = options.escapeTarget ?? (typeof document !== 'undefined' ? document : this.container);
    this.getBindingsFn = options.getBindings ?? (() => options.bindings ?? []);

    this.matchMediaFn = options.matchMedia;
    this.onToggle = options.onToggle;
    this.syncVisibility();
    this.escapeTarget?.addEventListener?.('keydown', this.onEscapeKeyDown);
  }

  /** Returns `true` when the shortcut help dialog is currently visible. */
  isOpen(): boolean { return this.opened; }
  /** Returns `true` when `prefers-reduced-motion: reduce` is active. */
  isReducedMotion(): boolean { return prefersReducedMotion(this.matchMediaFn); }

  /** Re-renders grouped shortcut rows into the overlay container. */
  render(): string {
    const html = renderShortcutOverlayHtml(groupShortcutsByCategory(this.getBindingsFn()), { reducedMotion: this.isReducedMotion() });
    if (this.container) {
      this.closeButton?.removeEventListener?.('click', this.onCloseClick);
      this.container.innerHTML = html;
      this.closeButton = this.container.querySelector?.('[data-cmd="close-shortcuts"]') ?? null;
      this.closeButton?.addEventListener?.('click', this.onCloseClick);
    }
    return html;
  }

  /** Opens the shortcut help overlay, refreshes its markup, and syncs ARIA attributes. */
  open(): boolean {
    if (this.destroyed) return false;
    this.opened = true;
    this.render();
    this.syncVisibility();
    this.onToggle?.(true);
    return true;
  }

  /** Closes the shortcut help overlay and syncs ARIA visibility attributes. */
  close(): boolean {
    if (this.destroyed || !this.opened) return false;
    this.opened = false;
    this.syncVisibility();
    this.onToggle?.(false);
    return true;
  }

  /** Toggles the shortcut help overlay open/closed and returns the resulting state. */
  toggle(): boolean {
    if (this.destroyed) return this.opened;
    return this.opened ? !this.close() : this.open();
  }

  /** Removes Escape/close listeners and prevents further state updates. */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.escapeTarget?.removeEventListener?.('keydown', this.onEscapeKeyDown);
    this.closeButton?.removeEventListener?.('click', this.onCloseClick);
    this.closeButton = null;
  }

  private syncVisibility(): void {
    if (!this.container) return;
    this.container.setAttribute?.('role', 'dialog');
    this.container.setAttribute?.('aria-label', 'Keyboard Shortcuts');
    this.container.setAttribute?.('data-open', this.opened ? 'true' : 'false');

    this.container.setAttribute?.('data-reduced-motion', this.isReducedMotion() ? 'true' : 'false');
    this.container.setAttribute?.('aria-hidden', this.opened ? 'false' : 'true');
    if ('hidden' in this.container) this.container.hidden = !this.opened;
  }
}

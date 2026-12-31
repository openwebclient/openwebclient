import { PLAYER_COMMAND } from '@openwebclient/data-types/player';
import { emitComponentEvent } from '@openwebclient/ui-kit/dom-utils';
import { PLAYER_CHROME_DATA_ATTR, PLAYER_CHROME_EVENT } from '../playerChromeProtocol.ts';
import type {
  TheaterActionDetail,
  TheaterButtonLike,
  TheaterControllerOptions,
  TheaterStageLike,
} from './types.ts';

const hasWebkitFullscreen = (doc: Document): doc is Document & { webkitFullscreenElement?: Element | null } =>
  'webkitFullscreenElement' in doc;

const readDocumentFullscreen = (): boolean => {
  if (typeof document === 'undefined') return false;
  return Boolean(document.fullscreenElement ?? (hasWebkitFullscreen(document) ? document.webkitFullscreenElement : null));
};

/**
 * Manages fill-viewport theater presentation state (`isTheater`) independently
 * from native browser fullscreen, syncing stage/button attributes and emitting
 * `'sbc-player-action'` events.
 */
export class TheaterController {
  private theater: boolean;
  private destroyed = false;
  private readonly host: EventTarget | null;
  private readonly stage: TheaterStageLike | null;
  private readonly button: TheaterButtonLike | null;
  private readonly isFullscreenFn: () => boolean;
  private readonly onExitFullscreen: (() => void) | undefined;
  private readonly onChange: ((enabled: boolean) => void) | undefined;

  private readonly handleButtonClick = (): void => {
    this.toggle();
  };

  /** Creates a `TheaterController`, syncs initial DOM attributes, and binds `#btn-theater`. */
  constructor(options: TheaterControllerOptions = {}) {
    this.host = options.host ?? null;
    this.stage = options.stage ?? null;
    this.button = options.button ?? null;
    this.theater = Boolean(options.initialTheater);

    this.onExitFullscreen = options.onExitFullscreen;
    this.onChange = options.onChange;
    this.isFullscreenFn =
      options.isFullscreen ??
      (() => this.stage?.getAttribute?.(PLAYER_CHROME_DATA_ATTR.FULLSCREEN) === 'true' || readDocumentFullscreen());

    this.syncAttributes();
    this.button?.addEventListener?.('click', this.handleButtonClick);
  }

  /** Returns `true` when theater mode is active (distinct from native fullscreen). */
  isTheater(): boolean {
    return this.theater;
  }

  /** Returns `true` when native fullscreen is currently active. */
  isFullscreen(): boolean {
    return this.isFullscreenFn();
  }

  /** Sets theater presentation state, syncs attributes, and emits `'sbc-player-action'` on change. */
  setTheater(enabled: boolean): boolean {
    if (this.destroyed) return this.theater;
    const next = Boolean(enabled);
    const isFullscreen = this.isFullscreenFn();

    if (isFullscreen && next) {
      this.onExitFullscreen?.();
    }

    const changed = next !== this.theater;
    this.theater = next;
    this.syncAttributes();

    if (!changed) return this.theater;

    const detail: TheaterActionDetail = {
      command: PLAYER_COMMAND.TOGGLE_THEATER,
      theater: this.theater,
    };
    emitComponentEvent(this.host, PLAYER_CHROME_EVENT.PLAYER_ACTION, detail);
    this.onChange?.(this.theater);
    return this.theater;
  }

  /** Toggles theater presentation state and returns the updated boolean. */
  toggle(): boolean {
    return this.setTheater(!this.theater);
  }

  /** Detaches all event listeners and disables further mutations. */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.button?.removeEventListener?.('click', this.handleButtonClick);
  }

  private syncAttributes(): void {
    const val = this.theater ? 'true' : 'false';
    this.stage?.setAttribute?.(PLAYER_CHROME_DATA_ATTR.THEATER, val);
    this.button?.setAttribute?.('aria-pressed', val);
    this.button?.setAttribute?.(PLAYER_CHROME_DATA_ATTR.THEATER, val);
    this.button?.setAttribute?.('aria-label', this.theater ? 'Exit Theater Mode (T)' : 'Enter Theater Mode (T)');
  }
}

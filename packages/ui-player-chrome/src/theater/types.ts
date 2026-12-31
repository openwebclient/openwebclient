import type { PLAYER_COMMAND } from '@openwebclient/data-types/player';

/** Structural stage element contract manipulated by `TheaterController`. */
export interface TheaterStageLike {
  getAttribute?(name: string): string | null;
  setAttribute?(name: string, value: string): void;
  removeAttribute?(name: string): void;
}

/** Structural toggle button contract (`#btn-theater`) bound by `TheaterController`. */
export interface TheaterButtonLike {
  getAttribute?(name: string): string | null;
  setAttribute?(name: string, value: string): void;
  addEventListener?(type: string, listener: (ev: Event) => void): void;
  removeEventListener?(type: string, listener: (ev: Event) => void): void;
}

/** Detail payload emitted with `'sbc-player-action'` when theater mode changes. */
export type TheaterActionDetail = {
  readonly command: typeof PLAYER_COMMAND.TOGGLE_THEATER;
  readonly theater: boolean;
};

/** Configuration accepted by `TheaterController`. */
export interface TheaterControllerOptions {
  readonly host?: EventTarget | null | undefined;
  readonly stage?: TheaterStageLike | null | undefined;
  readonly button?: TheaterButtonLike | null | undefined;
  readonly initialTheater?: boolean | undefined;
  readonly isFullscreen?: (() => boolean) | undefined;
  readonly onExitFullscreen?: (() => void) | undefined;
  readonly onChange?: ((enabled: boolean) => void) | undefined;
}

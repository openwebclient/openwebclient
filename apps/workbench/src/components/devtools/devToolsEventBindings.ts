import { bindAppDevToolsEvents } from '@openwebclient/app-kit/devtools';
import type { SbcDevToolsOverlay } from '#src/index.js';

/** Callbacks wired by `bindDevToolsDocumentEvents`. */
export interface DevToolsDocumentBindings {
  readonly flags: Record<string, boolean>;
  readonly overlay: SbcDevToolsOverlay;
  readonly sync: () => void;
  readonly onSelectTheme: (themeId: string) => void;
  readonly onSelectTarget: (targetId: string) => void;
  readonly onSelectBackend: (flavor: string) => void;
  readonly onToggleLayoutStrict?: ((enabled: boolean) => void) | undefined;
  readonly onSelectLayoutMode?: ((mode: string) => void) | undefined;
  readonly onSelectLayoutScale?: ((scale01: number) => void) | undefined;
  readonly onToggleOpen?: ((open: boolean, overlay: SbcDevToolsOverlay) => void) | undefined;
}

/** Wires all `sbc-devtools-*` CustomEvents cleanly without unsafe casts. */
export const bindDevToolsDocumentEvents = (ctx: DevToolsDocumentBindings): void => {
  bindAppDevToolsEvents(ctx);
};

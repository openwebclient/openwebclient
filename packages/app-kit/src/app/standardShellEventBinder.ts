import { createEventBinder, type SharedEventBinder } from '../shell/eventBinder.ts';
import { createShellKeyHandler } from '../shell/shellKeyHandler.ts';
import type { StandardShellEventBinderOptions } from './types/index.ts';

/** Handle returned by `createStandardShellEventBinder`. */
export interface StandardShellEventBinderHandle {
  readonly binder: SharedEventBinder;
  unbind(): void;
}

/**
 * Binds standard OpenClient shell events (`sbc-navigate`, `sbc-utility-action`,
 * global keyboard/LRUD shortcuts, and `pagehide` teardown) with clean unbinding.
 */
export const createStandardShellEventBinder = (
  options: StandardShellEventBinderOptions,
): StandardShellEventBinderHandle => {
  const binder = createEventBinder(options.rootContainer, options.renderView);

  binder.on<{ readonly path?: string }>('sbc-navigate', (detail) => {
    if (detail?.path) options.router.navigate(detail.path);
  });

  if (options.onUtilityAction) {
    const onUtility = options.onUtilityAction;
    binder.on<{ readonly action?: string }>('sbc-utility-action', (detail) => {
      if (detail?.action) onUtility(detail.action);
    });
  }

  const isShellKeyEvent = (ev: Event): ev is KeyboardEvent =>
    typeof KeyboardEvent !== 'undefined'
      ? ev instanceof KeyboardEvent
      : 'key' in ev && typeof ev.key === 'string';

  const win = options.windowTarget ?? (typeof window !== 'undefined' ? window : null);
  const keyListener: EventListener | null = options.keyHandlerDeps
    ? (() => {
        const handleKey = createShellKeyHandler(options.keyHandlerDeps);
        return (ev: Event) => {
          if (isShellKeyEvent(ev)) {
            handleKey(ev);
          }
        };
      })()
    : null;

  if (win && keyListener) {
    win.addEventListener('keydown', keyListener);
  }

  const pageHideListener: EventListener | null = options.onPageHide
    ? () => options.onPageHide?.()
    : null;

  if (win && pageHideListener) {
    win.addEventListener('pagehide', pageHideListener);
  }

  return {
    binder,
    unbind(): void {
      binder.unbind();
      if (win && keyListener) win.removeEventListener('keydown', keyListener);
      if (win && pageHideListener) win.removeEventListener('pagehide', pageHideListener);
    },
  };
};

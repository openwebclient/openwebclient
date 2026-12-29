import { isRecord } from '@openwebclient/primitives/guards';
import type {
  AppVisibilityLifecycleHandle,
  AppVisibilityLifecycleOptions,
  TvBackAction,
  TvBackActionResult,
  TvExitConfirmationGuard,
  TvExitConfirmationGuardOptions,
  TvExitDispatchTarget,
  TvRuntimeGlobalLike,
} from './types.ts';

/** Canonical OEM remote Back key codes for Samsung Tizen (`10009`) and LG webOS (`461`). */
export const TV_BACK_KEY_CODES = Object.freeze({ tizen: 10009, webos: 461 });

const normalizeRoute = (route: string): string => {
  const t = route.trim();
  return !t || t === '/' ? '/' : (t.replace(/\/+$/, '') || '/');
};

const readFunctionProp = (target: unknown, key: string): (() => void) | undefined => {
  if (!isRecord(target)) return undefined;
  const val: unknown = target[key];
  return typeof val === 'function' ? () => { Reflect.apply(val, target, []); } : undefined;
};

const resolveTvRuntimeGlobal = (override?: TvRuntimeGlobalLike): TvRuntimeGlobalLike | null => {
  if (override) return override;
  const g: unknown = globalThis;
  if (!isRecord(g)) return null;

  const tizen: unknown = g['tizen'];
  const webOS: unknown = g['webOS'];
  const tizenApp = isRecord(tizen) ? tizen['application'] : undefined;
  const getCurrentApp = isRecord(tizenApp) ? tizenApp['getCurrentApplication'] : undefined;
  const platformBack = readFunctionProp(webOS, 'platformBack');

  const resolvedTizen = typeof getCurrentApp === 'function'
    ? {
        application: {
          getCurrentApplication: () => {
            const current: unknown = Reflect.apply(getCurrentApp, tizenApp, []);
            const exit = readFunctionProp(current, 'exit');
            return exit ? { exit } : undefined;
          },
        },
      }
    : undefined;

  return {
    ...(resolvedTizen ? { tizen: resolvedTizen } : {}),
    ...(platformBack ? { webOS: { platformBack } } : {}),
  };
};

/** Enforces Samsung Tizen (`10009`) and LG webOS (`461`) root-back exit confirmation before quitting. */
export const createTvExitConfirmationGuard = (options: TvExitConfirmationGuardOptions = {}): TvExitConfirmationGuard => {
  const rootRoute = normalizeRoute(options.rootRoute ?? '/');
  const runtime = resolveTvRuntimeGlobal(options.runtimeGlobal);
  let exitDialogOpen = false;
  const res = (action: TvBackAction, open = exitDialogOpen): TvBackActionResult => ({ action, exitDialogOpen: open });

  const cancelExit = (): void => {
    if (!exitDialogOpen) return;
    exitDialogOpen = false;
    options.onRestoreFocus?.();
  };

  const handleBack = (currentRoute: string, hasOpenModal = false): TvBackActionResult => {
    if (hasOpenModal) return res('close-modal');
    if (normalizeRoute(currentRoute) !== rootRoute) return res('navigate-back');
    if (exitDialogOpen) { cancelExit(); return res('cancel-exit-dialog', false); }
    exitDialogOpen = true;
    return res('open-exit-dialog', true);
  };

  const confirmExit = (): TvExitDispatchTarget => {
    exitDialogOpen = false;
    if (typeof options.exitApp === 'function') { options.exitApp(); return 'custom'; }
    const tizenApp = runtime?.tizen?.application?.getCurrentApplication?.();
    if (typeof tizenApp?.exit === 'function') { tizenApp.exit(); return 'tizen'; }
    if (typeof runtime?.webOS?.platformBack === 'function') { runtime.webOS.platformBack(); return 'webos'; }
    return 'none';
  };

  return { handleBack, confirmExit, cancelExit, isExitDialogOpen: () => exitDialogOpen };
};

/** Binds W3C `visibilitychange` and `pagehide` to deduplicate media suspend/resume with idempotent `destroy()`. */
export const bindAppVisibilityLifecycle = (options: AppVisibilityLifecycleOptions): AppVisibilityLifecycleHandle => {
  const doc = options.documentTarget !== undefined ? options.documentTarget : (typeof document !== 'undefined' ? document : null);
  const win = options.windowTarget !== undefined ? options.windowTarget : (typeof window !== 'undefined' ? window : null);
  const isHidden = (): boolean => Boolean(doc && (doc.visibilityState === 'hidden' || doc.hidden === true));
  let suspended = isHidden();
  let destroyed = false;

  const triggerSuspend = (): void => {
    if (destroyed || suspended) return;
    suspended = true;
    options.onSuspend();
  };

  const onVis = (): void => {
    if (isHidden()) { triggerSuspend(); return; }
    if (destroyed || !suspended) return;
    suspended = false;
    options.onResume();
  };

  doc?.addEventListener('visibilitychange', onVis);
  win?.addEventListener('pagehide', triggerSuspend);
  return {
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      doc?.removeEventListener('visibilitychange', onVis);
      win?.removeEventListener('pagehide', triggerSuspend);
    },
    isSuspended: () => suspended,
  };
};

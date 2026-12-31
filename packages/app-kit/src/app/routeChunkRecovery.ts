import type { AppViewId } from '../routing/index.ts';

const CHUNK_RELOAD_PREFIX = 'openclient:chunk-reload:';
const CHUNK_RELOAD_COOLDOWN_MS = 30_000;

/** Minimal storage contract used for stale-chunk reload deduplication. */
export interface ChunkRecoveryStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Optional overrides for testing or customizing stale-chunk route recovery. */
export interface ChunkRecoveryOptions {
  readonly storage?: ChunkRecoveryStorage | null;
  readonly reload?: () => void;
  readonly now?: () => number;
}

/** Returns true when an error represents a failed dynamic import / stale JS chunk fetch. */
export const isChunkLoadError = (err: unknown): boolean => {
  if (err instanceof Error) {
    if (err.name === 'ChunkLoadError') return true;
    return /ChunkLoadError|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(
      err.message,
    );
  }
  if (typeof err === 'string') {
    return /ChunkLoadError|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(
      err,
    );
  }
  return false;
};

const resolveDefaultStorage = (): ChunkRecoveryStorage | null => {
  try {
    return typeof globalThis !== 'undefined' && 'sessionStorage' in globalThis ? globalThis.sessionStorage : null;
  } catch {
    return null;
  }
};

/**
 * Attempts a `sessionStorage`-guarded 1-shot reload (at most once per 30s per route)
 * when a stale-chunk dynamic import fails across a CDN deploy.
 */
export const tryStaleChunkReload = (route: string, options?: ChunkRecoveryOptions): boolean => {
  const storage = options?.storage !== undefined ? options.storage : resolveDefaultStorage();
  const reload =
    options?.reload ??
    (() => {
      if (typeof globalThis !== 'undefined' && 'location' in globalThis) {
        globalThis.location?.reload();
      }
    });
  const now = (options?.now ?? Date.now)();
  const key = `${CHUNK_RELOAD_PREFIX}${route}`;

  try {
    const raw = storage?.getItem(key) ?? null;
    if (raw !== null) {
      const lastTs = Number(raw);
      if (Number.isFinite(lastTs) && now - lastTs < CHUNK_RELOAD_COOLDOWN_MS) return false;
    }
    storage?.setItem(key, String(now));
  } catch {
    return false;
  }

  reload();
  return true;
};

const extractRecoveryAction = (ev: Event): string | null => {
  if (!('detail' in ev)) return null;
  const detail: unknown = ev.detail;
  if (typeof detail !== 'object' || detail === null || !('action' in detail)) return null;
  const action: unknown = detail.action;
  return typeof action === 'string' ? action : null;
};

/** Options for rendering `<sbc-error-screen>` inside the shell view host on route failure. */
export interface RenderRouteErrorOptions {
  readonly viewHostEl: HTMLElement | null;
  readonly doc: Document | null;
  readonly isChunkError: boolean;
  readonly onRetry: () => void;
  readonly keepAliveSlots: ReadonlyMap<AppViewId, HTMLElement>;
}

/** Renders `<sbc-error-screen>` (`ERR-NET-001`) with a Retry handler into `viewHostEl`. */
export const renderRouteErrorScreen = (options: RenderRouteErrorOptions): void => {
  const { viewHostEl, doc, isChunkError, onRetry, keepAliveSlots } = options;
  if (!viewHostEl || !doc) return;

  for (const slot of keepAliveSlots.values()) slot.hidden = true;
  for (const child of Array.from(viewHostEl.children)) {
    if (!child.hasAttribute('data-keep-alive-view')) child.remove();
  }

  const errEl = doc.createElement('sbc-error-screen');
  Object.assign(errEl, {
    errorInfo: {
      code: 'ERR-NET-001',
      category: 'network',
      title: isChunkError ? 'App Update Available' : 'Unable to Load View',
      message: isChunkError
        ? 'A newer version of this app was deployed. Retry to reload the updated view.'
        : 'This view failed to load. Check your connection and retry.',
      retryable: true,
      actions: [{ action: 'retry', label: 'Retry', primary: true }],
    },
  });

  errEl.addEventListener('sbc-error-recovery', (ev) => {
    if (extractRecoveryAction(ev) === 'retry') onRetry();
  });
  viewHostEl.appendChild(errEl);
};

/** Handles dynamic-import/view load errors inside `renderRoute` via 1-shot reload or `<sbc-error-screen>`. */
export const handleRouteLoadError = (options: {
  readonly err: unknown;
  readonly route: string;
  readonly chunkRecovery?: ChunkRecoveryOptions | undefined;
  readonly clearActiveView: () => void;
  readonly viewHostEl: HTMLElement | null;
  readonly doc: Document | null;
  readonly onRetry: () => void;
  readonly keepAliveSlots: ReadonlyMap<AppViewId, HTMLElement>;
}): void => {
  const chunkErr = isChunkLoadError(options.err);
  if (chunkErr && tryStaleChunkReload(options.route, options.chunkRecovery)) return;

  options.clearActiveView();
  renderRouteErrorScreen({
    viewHostEl: options.viewHostEl,
    doc: options.doc,
    isChunkError: chunkErr,
    onRetry: options.onRetry,
    keepAliveSlots: options.keepAliveSlots,
  });
};

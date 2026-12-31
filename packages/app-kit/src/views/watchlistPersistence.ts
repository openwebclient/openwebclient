import { STORE_ACTIONS } from '@openwebclient/core';
import { STORAGE_KEYS } from '@openwebclient/primitives/storage-keys';

/** Default `localStorage` key for persisted OpenClient watchlist items. */
export const DEFAULT_WATCHLIST_STORAGE_KEY = STORAGE_KEYS.WATCHLIST;

/** Minimal persisted watchlist record shape. */
export interface PersistedWatchlistItem {
  readonly id: string;
  readonly [key: string]: unknown;
}

/** Minimal storage contract compatible with `window.localStorage` and test doubles. */
export interface WatchlistStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const isPersistedWatchlistItem = (value: unknown): value is PersistedWatchlistItem =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  typeof Reflect.get(value, 'id') === 'string' &&
  String(Reflect.get(value, 'id')).length > 0;

const isWatchlistStorageLike = (value: unknown): value is WatchlistStorageLike =>
  typeof value === 'object' &&
  value !== null &&
  typeof Reflect.get(value, 'getItem') === 'function' &&
  typeof Reflect.get(value, 'setItem') === 'function';

const resolveStorage = (storage?: WatchlistStorageLike | null): WatchlistStorageLike | null => {
  if (storage !== undefined) return storage;
  if (typeof globalThis === 'undefined') return null;

  try {
    const ls: unknown = 'localStorage' in globalThis ? globalThis.localStorage : undefined;
    return isWatchlistStorageLike(ls) ? ls : null;
  } catch {
    return null;
  }
};

/** Reads persisted watchlist items from `localStorage`, returning `[]` on missing or corrupt data. */
export const readPersistedWatchlist = (
  storage?: WatchlistStorageLike | null,
  storageKey = DEFAULT_WATCHLIST_STORAGE_KEY,
): PersistedWatchlistItem[] => {
  const target = resolveStorage(storage);
  if (!target) return [];

  try {
    const raw = target.getItem(storageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isPersistedWatchlistItem) : [];
  } catch {
    return [];
  }
};

/** Persists watchlist items to `localStorage` safely, returning whether write succeeded. */
export const writePersistedWatchlist = (
  items: ReadonlyArray<PersistedWatchlistItem>,
  storage?: WatchlistStorageLike | null,
  storageKey = DEFAULT_WATCHLIST_STORAGE_KEY,
): boolean => {
  const target = resolveStorage(storage);
  if (!target) return false;

  try {
    target.setItem(storageKey, JSON.stringify(items));
    return true;
  } catch {
    /* rfc-allow RFC-001-NO-EMPTY-CATCH: ignore storage quota or private-mode errors */
    return false;
  }
};

/** Hydrates persisted watchlist items into `store` and subscribes to future watchlist updates. */
export const bindWatchlistPersistence = <TState extends { readonly watchlist: ReadonlyArray<PersistedWatchlistItem> }>(
  store: {
    dispatch?(action: string, payload?: unknown): void;
    subscribe(listener: (state: TState) => void): () => void;
  },
  storage?: WatchlistStorageLike | null,
  storageKey = DEFAULT_WATCHLIST_STORAGE_KEY,
): (() => void) => {
  const initial = readPersistedWatchlist(storage, storageKey);
  for (const item of initial) {
    store.dispatch?.(STORE_ACTIONS.WATCHLIST_TOGGLE, item);
  }

  let prevSerialized = JSON.stringify(initial);
  return store.subscribe((state) => {
    const nextSerialized = JSON.stringify(state.watchlist);
    if (nextSerialized === prevSerialized) return;
    prevSerialized = nextSerialized;
    writePersistedWatchlist(state.watchlist, storage, storageKey);
  });
};

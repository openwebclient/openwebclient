import type { ClientState, ReactiveStore } from '@openwebclient/core';

/** Minimal structural playback engine contract consumed by `selectPlayerState` / `selectPlayerStatus`. */
export interface SelectorPlaybackEngineLike<TState extends { readonly status: string } = { readonly status: string }> {
  getState(): TState;
}

/** Reads the full reactive client state snapshot through the selector boundary. */
export const selectStoreSnapshot = (store: ReactiveStore<ClientState>): ClientState =>
  store.getState();

/** Reads the user's saved watchlist items through the reactive store selector boundary. */
export const selectWatchlist = <TItem extends { readonly id: string } = { readonly id: string }>(
  store: ReactiveStore<ClientState>,
): ReadonlyArray<TItem> => {
  const raw: unknown = store.getState().watchlist;
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is TItem => Boolean(item && typeof item === 'object' && 'id' in item));
};

/** Reads user settings through the reactive store selector boundary. */
export const selectSettings = (store: ReactiveStore<ClientState>): ClientState['settings'] =>
  store.getState().settings;

/** Reads active notifications through the reactive store selector boundary. */
export const selectNotifications = (store: ReactiveStore<ClientState>): ClientState['notifications'] =>
  store.getState().notifications;

/** Reads current playback state through the selector boundary. */
export const selectPlayerState = <TState extends { readonly status: string }>(
  player: SelectorPlaybackEngineLike<TState>,
): TState => player.getState();

/** Reads current playback status string through the selector boundary. */
export const selectPlayerStatus = <TState extends { readonly status: string }>(
  player: SelectorPlaybackEngineLike<TState>,
): string => player.getState().status;

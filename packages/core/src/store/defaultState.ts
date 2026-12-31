import { isRecord } from '../guards.ts';
import type { StoreReducer } from '../types.ts';
import type { ClientState } from './clientState.ts';
import { STORE_ACTIONS, type BuiltInStoreActionType } from './storeActions.ts';

export type { ClientState, RuntimeConfigSnapshotLike } from './clientState.ts';
export { STORE_ACTIONS, type BuiltInStoreActionType } from './storeActions.ts';

export const createDefaultClientState = (): ClientState => {
  return {
    route: { path: '/', params: {}, query: {} },
    session: { authenticated: false, userId: null, accountPlan: 'free', expired: false },
    profiles: { items: [], activeProfileId: null },
    catalog: { hero: null, rails: [], selectedItem: null, searchResults: [], query: '' },
    watchlist: [],
    watchHistory: [],
    playhead: { itemId: null, positionSec: 0, durationSec: 0, state: 'idle' },
    upNext: { item: null, countdownSec: 0, visible: false },
    settings: {
      appLanguage: 'en-US',
      audioLanguage: 'en-US',
      subtitleLanguage: 'off',
      closedCaptions: false,
      matureContentEnabled: false,
      autoplayNext: true,
      textDirection: 'ltr',
    },
    notifications: [],
    activePanel: null,
    activeError: null,
    featureFlags: {},
  };
};

const isRecordWithId = (value: unknown): value is { id: string; [key: string]: unknown } => {
  return isRecord(value) && typeof value['id'] === 'string';
};

/** Default pure reducers handling auth, watchlist, history, settings, notifications, and playback actions. */
export const BUILT_IN_REDUCERS: Readonly<Record<BuiltInStoreActionType, StoreReducer<ClientState>>> = Object.freeze({
  [STORE_ACTIONS.STATE_PATCH]: (prev, payload) => {
    const rec = isRecord(payload) ? payload : null;
    return rec ? { ...prev, ...rec } : prev;
  },
  [STORE_ACTIONS.AUTH_SET_SESSION]: (prev, payload) => {
    const rec = isRecord(payload) ? payload : null;
    if (!rec) return prev;

    const user = isRecord(rec['user']) ? rec['user'] : null;
    const authenticated = typeof rec['authenticated'] === 'boolean' ? rec['authenticated'] : rec['status'] === 'authenticated';
    const userId = typeof rec['userId'] === 'string' ? rec['userId'] : typeof user?.['id'] === 'string' ? user['id'] : prev.session.userId;

    return {
      ...prev,
      session: {
        ...prev.session,
        authenticated,
        userId,
        user: user ?? prev.session.user ?? null,
        token: typeof rec['token'] === 'string' ? rec['token'] : (prev.session.token ?? null),
        expired: Boolean(rec['expired']),
      },
    };
  },
  [STORE_ACTIONS.WATCHLIST_TOGGLE]: (prev, payload) => {
    if (!isRecordWithId(payload)) return prev;
    const exists = prev.watchlist.some((w) => w.id === payload.id);
    return {
      ...prev,
      watchlist: exists
        ? prev.watchlist.filter((w) => w.id !== payload.id)
        : [payload, ...prev.watchlist],
    };
  },
  [STORE_ACTIONS.HISTORY_RECORD]: (prev, payload) => {
    if (!isRecordWithId(payload)) return prev;
    const filtered = prev.watchHistory.filter((h) => h.id !== payload.id);
    return {
      ...prev,
      watchHistory: [{ ...payload, updatedAt: Date.now() }, ...filtered].slice(0, 50),
    };
  },
  [STORE_ACTIONS.HISTORY_CLEAR]: (prev) => ({ ...prev, watchHistory: [] }),
  [STORE_ACTIONS.SETTINGS_UPDATE]: (prev, payload) => {
    return isRecord(payload) ? { ...prev, settings: { ...prev.settings, ...payload } } : prev;
  },
  [STORE_ACTIONS.PROFILE_SELECT]: (prev, payload) => ({
    ...prev,
    profiles: { ...prev.profiles, activeProfileId: typeof payload === 'string' ? payload : null },
  }),
  [STORE_ACTIONS.NOTIFICATION_PUSH]: (prev, payload) => {
    if (!isRecord(payload)) return prev;
    const msg = typeof payload['message'] === 'string' ? payload['message'].trim() : '';
    if (msg && prev.notifications.some((n) => n['message'] === msg)) return prev;
    const note = {
      id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...payload,
    };
    return { ...prev, notifications: [...prev.notifications, note] };
  },
  [STORE_ACTIONS.NOTIFICATION_DISMISS]: (prev, payload) => ({
    ...prev,
    notifications: prev.notifications.filter((n) => n.id !== payload),
  }),
  [STORE_ACTIONS.PLAYHEAD_UPDATE]: (prev, payload) => {
    return isRecord(payload) ? { ...prev, playhead: { ...prev.playhead, ...payload } } : prev;
  },
  [STORE_ACTIONS.ERROR_SET]: (prev, payload) => ({ ...prev, activeError: isRecord(payload) ? payload : null }),
  [STORE_ACTIONS.FLAGS_SET]: (prev, payload) => {
    return isRecord(payload) ? { ...prev, featureFlags: { ...prev.featureFlags, ...payload } } : prev;
  },
});

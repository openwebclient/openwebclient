import { createEnumGuard, freezeEnumValues } from '@openwebclient/data-types/account';

/** Canonical `EventBus` channel identifiers used by Jellyfin SyncPlay socket reconciliation. */
export const JELLYFIN_SYNCPLAY_EVENT = /*#__PURE__*/ Object.freeze({
  SYNCPLAY: 'jellyfin:syncplay',
  SYNCPLAY_PLAN: 'jellyfin:syncplay-plan',
  SYNCPLAY_RESYNC: 'jellyfin:syncplay-resync',
  SOCKET_OPEN: 'jellyfin:socket-open',
} as const);

/** Union of canonical `JELLYFIN_SYNCPLAY_EVENT` channel strings. */
export type JellyfinSyncPlayEvent = (typeof JELLYFIN_SYNCPLAY_EVENT)[keyof typeof JELLYFIN_SYNCPLAY_EVENT];

/** Ordered list of canonical `JellyfinSyncPlayEvent` channels. */
export const JELLYFIN_SYNCPLAY_EVENTS: readonly JellyfinSyncPlayEvent[] = freezeEnumValues(JELLYFIN_SYNCPLAY_EVENT);

/** Runtime type guard verifying whether a value is a canonical `JellyfinSyncPlayEvent`. */
export const isJellyfinSyncPlayEvent = createEnumGuard(JELLYFIN_SYNCPLAY_EVENTS);

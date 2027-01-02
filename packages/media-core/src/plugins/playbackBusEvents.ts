/** Canonical `playback:*` EventBus channel identifiers consumed by `media-core` plugins. */
export const PLAYBACK_BUS_EVENT = /*#__PURE__*/ Object.freeze({
  LOADED: 'playback:loaded',
  TIMEUPDATE: 'playback:timeupdate',
  STOPPED: 'playback:stopped',
  ENDED: 'playback:ended',
  EVICTED: 'playback:evicted',
  LEASE_RENEWED: 'playback:lease-renewed',
  LEASE_RELEASED: 'playback:lease-released',
} as const);

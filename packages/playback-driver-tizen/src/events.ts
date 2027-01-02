/** Canonical AVPlay driver EventBus channel constants. */
export const AVPLAY_EVENT = /*#__PURE__*/ Object.freeze({
  BUFFERING: 'avplay:buffering',
  BUFFERING_PROGRESS: 'avplay:buffering-progress',
  TIMEUPDATE: 'avplay:timeupdate',
  ENDED: 'avplay:ended',
  ERROR: 'avplay:error',
  SUSPENDED: 'avplay:suspended',
  LIVE_REANCHORED: 'avplay:live-reanchored',
  WAKE_FAILED: 'avplay:wake-failed',
  RESTORED: 'avplay:restored',
} as const);

/** Canonical platform lifecycle EventBus channel constants. */
export const PLATFORM_EVENT = /*#__PURE__*/ Object.freeze({
  SUSPEND: 'platform:suspend',
  RESUME: 'platform:resume',
} as const);

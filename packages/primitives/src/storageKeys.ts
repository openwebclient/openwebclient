/**
 * Unified canonical `localStorage` / persistence key registry across all OpenClient packages and SPAs.
 * Consolidates previously scattered `openclient-*`, `sbc-*`, `openclient.*`, `openclient:*`, and
 * `domain:key` schemes into one frozen registry.
 */
export const STORAGE_KEYS = /*#__PURE__*/ Object.freeze({
  DISPLAY_THEME: 'openclient-theme',
  BRAND_THEME: 'sbc-brand-theme',
  APP_PREFERENCES: 'openclient:preferences:v1',
  PLAYER_PREFERENCES: 'sbc-player-preferences',
  PLAYER_AUTOPLAY_NEXT_LEGACY: 'sbc-player-autoplay-next',
  GUIDED_TOUR_DISMISSED: 'openclient.guidedTourDismissed.v1',
  WORKBENCH_GUIDED_TOUR_DISMISSED: 'openclient.workbench.guidedTourDismissed.v1',
  WORKBENCH_SERVERS: 'openclient:workbench:servers:v1',
  WATCHLIST: 'openwebclient.watchlist.v1',
  SERVERS: 'openclient:servers:v1',
  AUTO_THEME_ON_SERVER_SWITCH: 'openclient:auto-theme-on-server-switch',
  PRESENTATION_OVERRIDES: 'openclient:presentation-overrides:v1',
  STREAM_GATEWAY: 'openclient.streamGatewayUrl',
  DRM_OFFLINE_LICENSES: 'drm:offline-licenses',
  BACKEND_SERVER_REGISTRY: 'backend:server-registry',
  RUNTIME_PROFILES: 'client-env-config:runtime-profiles',
} as const);

/** Union of canonical OpenClient storage key values. */
export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

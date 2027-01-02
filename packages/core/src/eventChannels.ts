/**
 * Canonical EventBus channel names emitted and subscribed to across `@openwebclient/core`
 * (`RFC-001-TOTAL-COUPLED-REGISTRIES`).
 */
export const CORE_EVENT_CHANNELS = /*#__PURE__*/ Object.freeze({
  A11Y_ANNOUNCE: 'a11y:announce',
  CONSENT_UPDATED: 'consent:updated',
  DEEPLINK_CAPTURED: 'deeplink:captured',
  DEEPLINK_RESUMED: 'deeplink:resumed',
  ERROR_BUSINESS_RESTRICTION: 'error:business-restriction',
  ERROR_CLEARED: 'error:cleared',
  ERROR_REPORTED: 'error:reported',
  EXPERIMENT_EXPOSURE: 'experiment:exposure',
  EXPERIMENT_REWARD: 'experiment:reward',
  FLAGS_UPDATED: 'flags:updated',
  I18N_CHANGE: 'i18n:change',
  INPUT_MODE_CHANGE: 'input:mode-change',
  PLUGIN_DESTROYED: 'plugin:destroyed',
  PLUGIN_REGISTERED: 'plugin:registered',
  PWA_REGISTERED: 'pwa:registered',
  PWA_UPDATE_APPLIED: 'pwa:update-applied',
  PWA_UPDATE_READY: 'pwa:update-ready',
  ROUTER_CHANGE: 'router:change',
  TELEMETRY_FLUSHED: 'telemetry:flushed',
  TELEMETRY_TRACKED: 'telemetry:tracked',
} as const);

/** Closed-world union of canonical `@openwebclient/core` EventBus channel names. */
export type CoreEventChannel = (typeof CORE_EVENT_CHANNELS)[keyof typeof CORE_EVENT_CHANNELS];

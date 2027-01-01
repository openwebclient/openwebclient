/** Canonical categories accepted by the Option B `/v1/ops/signals` backend endpoint. */
export const CLIENT_OPS_SIGNAL_KIND = /*#__PURE__*/ Object.freeze({
  WEB_VITAL: 'web_vital',
  PLAYBACK_QOE: 'playback_qoe',
  ROUTE_VIEW: 'route_view',
  RUNTIME_ERROR: 'runtime_error',
  MEMORY_SNAPSHOT: 'memory_snapshot',
  CUSTOM: 'custom',
} as const);

/** Categories accepted by the Option B `/v1/ops/signals` backend endpoint. */
export type ClientOpsSignalKind =
  (typeof CLIENT_OPS_SIGNAL_KIND)[keyof typeof CLIENT_OPS_SIGNAL_KIND];

const CLIENT_OPS_SIGNAL_KINDS: ReadonlySet<string> = new Set(
  Object.values(CLIENT_OPS_SIGNAL_KIND),
);

/** Runtime type guard verifying whether a value is a canonical `ClientOpsSignalKind`. */
export const isClientOpsSignalKind = (value: unknown): value is ClientOpsSignalKind =>
  typeof value === 'string' && CLIENT_OPS_SIGNAL_KINDS.has(value);

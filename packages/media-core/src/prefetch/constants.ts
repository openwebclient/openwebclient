/** Supported URL protocols for prefetch preconnect hints. */
export const PREFETCH_PROTOCOL = /*#__PURE__*/ Object.freeze({
  HTTP: 'http:',
  HTTPS: 'https:',
} as const);

/** Canonical EventBus channel constants emitted by `createPrefetchCoordinator`. */
export const PREFETCH_EVENT = /*#__PURE__*/ Object.freeze({
  WARMED: 'prefetch:warmed',
  ABORTED: 'prefetch:aborted',
} as const);

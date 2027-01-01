import { CATALOG_STREAM_FORMAT } from '@openwebclient/app-kit/catalog';

/** Canonical fallback defaults shared across OpenClient workbench routes, bridges, and state views. */
export const WORKBENCH_DEFAULTS = /*#__PURE__*/ Object.freeze({
  storageScope: 'local',
  detailsPathPrefix: '/details/',
  streamFormat: CATALOG_STREAM_FORMAT.DASH,
} as const);

/** Shape of `WORKBENCH_DEFAULTS`. */
export type WorkbenchDefaults = typeof WORKBENCH_DEFAULTS;

import { DRM_KEY_SYSTEM, isDrmKeySystem, type DrmKeySystem } from '@openwebclient/data-types/device';

/** Standard EME key system identifiers supported across desktop, mobile, and CTV clients. */
export const DRM_KEY_SYSTEMS = DRM_KEY_SYSTEM;

export { isDrmKeySystem, type DrmKeySystem };

/** Supported HDCP output protection tiers for resolution/bitrate capping. */
export const HDCP_VERSIONS = Object.freeze({
  HDCP_2_2: 'hdcp-2.2',
  HDCP_1_4: 'hdcp-1.4',
  NONE: 'none',
} as const);

export type HdcpVersion = (typeof HDCP_VERSIONS)[keyof typeof HDCP_VERSIONS];

const HDCP_VERSION_VALUES: ReadonlySet<string> = new Set(Object.values(HDCP_VERSIONS));

/** Runtime type guard for HDCP version identifiers. */
export const isHdcpVersion = (value: unknown): value is HdcpVersion =>
  typeof value === 'string' && HDCP_VERSION_VALUES.has(value);

/** Standard W3C EME MediaKeyStatus values surfaced on `keystatuseschange`. */
export const DRM_KEY_STATUSES = Object.freeze({
  USABLE: 'usable',
  EXPIRED: 'expired',
  OUTPUT_RESTRICTED: 'output-restricted',
  INTERNAL_ERROR: 'internal-error',
  STATUS_PENDING: 'status-pending',
  USABLE_IN_FUTURE: 'usable-in-future',
  RELEASED: 'released',
} as const);

export type DrmKeyStatus = (typeof DRM_KEY_STATUSES)[keyof typeof DRM_KEY_STATUSES];

const DRM_KEY_STATUS_VALUES: ReadonlySet<string> = new Set(Object.values(DRM_KEY_STATUSES));

/** Runtime type guard for W3C EME MediaKeyStatus values. */
export const isDrmKeyStatus = (value: unknown): value is DrmKeyStatus =>
  typeof value === 'string' && DRM_KEY_STATUS_VALUES.has(value);

/** Machine-readable DRM fault codes emitted on the runtime event bus or CodedError. */
export const DRM_ERROR_CODES = Object.freeze({
  UNSUPPORTED: 'DRM_UNSUPPORTED',
  LICENSE_ERR: 'DRM_LICENSE_ERR',
  SESSION_ERR: 'DRM_SESSION_ERR',
  OUTPUT_RESTRICTED: 'DRM_OUTPUT_RESTRICTED',
  LICENSE_EXPIRED: 'DRM_LICENSE_EXPIRED',
  INTERNAL_ERROR: 'DRM_INTERNAL_ERROR',
} as const);

export type DrmErrorCode = (typeof DRM_ERROR_CODES)[keyof typeof DRM_ERROR_CODES];

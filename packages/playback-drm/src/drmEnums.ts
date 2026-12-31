/** Standard EME key system identifiers supported across desktop, mobile, and CTV clients. */
export const DRM_KEY_SYSTEMS = Object.freeze({
  WIDEVINE: 'com.widevine.alpha',
  PLAYREADY: 'com.microsoft.playready',
  FAIRPLAY: 'com.apple.fps.1_0',
} as const);

export type DrmKeySystem = (typeof DRM_KEY_SYSTEMS)[keyof typeof DRM_KEY_SYSTEMS];

const DRM_KEY_SYSTEM_VALUES: ReadonlySet<string> = new Set(Object.values(DRM_KEY_SYSTEMS));

/** Runtime type guard for standard EME key system identifiers. */
export const isDrmKeySystem = (value: unknown): value is DrmKeySystem =>
  typeof value === 'string' && DRM_KEY_SYSTEM_VALUES.has(value);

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

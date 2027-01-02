import { DRM_KEY_SYSTEM, isDrmKeySystem, type DrmKeySystem } from '@openwebclient/data-types/device';
import type { ErrorTaxonomyCode } from '@openwebclient/data-types/error';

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

/** Descriptor metadata coupled to each `DrmErrorCode`. */
export interface DrmErrorDescriptor {
  readonly code: DrmErrorCode;
  readonly taxonomyCode: ErrorTaxonomyCode;
  readonly retryable: boolean;
  readonly defaultMessage: string;
}

const drmDescriptor = (
  code: DrmErrorCode,
  taxonomyCode: ErrorTaxonomyCode,
  retryable: boolean,
  defaultMessage: string,
): DrmErrorDescriptor => Object.freeze({ code, taxonomyCode, retryable, defaultMessage });

/** Exhaustive compile-time registry coupling every `DrmErrorCode` to its metadata. */
export const DRM_ERROR_REGISTRY: Readonly<Record<DrmErrorCode, DrmErrorDescriptor>> = Object.freeze({
  [DRM_ERROR_CODES.UNSUPPORTED]: drmDescriptor(
    DRM_ERROR_CODES.UNSUPPORTED,
    'ERR-DRM-002',
    false,
    'Content protection key system is not supported on this device.',
  ),
  [DRM_ERROR_CODES.LICENSE_ERR]: drmDescriptor(
    DRM_ERROR_CODES.LICENSE_ERR,
    'ERR-DRM-001',
    true,
    'DRM license acquisition request failed.',
  ),
  [DRM_ERROR_CODES.SESSION_ERR]: drmDescriptor(
    DRM_ERROR_CODES.SESSION_ERR,
    'ERR-DRM-001',
    true,
    'EME MediaKeySession initialization or update failed.',
  ),
  [DRM_ERROR_CODES.OUTPUT_RESTRICTED]: drmDescriptor(
    DRM_ERROR_CODES.OUTPUT_RESTRICTED,
    'ERR-DRM-003',
    false,
    'HDCP output protection requirement is not satisfied.',
  ),
  [DRM_ERROR_CODES.LICENSE_EXPIRED]: drmDescriptor(
    DRM_ERROR_CODES.LICENSE_EXPIRED,
    'ERR-DRM-001',
    true,
    'DRM license has expired and must be renewed.',
  ),
  [DRM_ERROR_CODES.INTERNAL_ERROR]: drmDescriptor(
    DRM_ERROR_CODES.INTERNAL_ERROR,
    'ERR-DRM-001',
    true,
    'Internal CDM or EME key-status error.',
  ),
});

/** Looks up the canonical descriptor for a `DrmErrorCode`. */
export const getDrmErrorDescriptor = (code: DrmErrorCode): DrmErrorDescriptor =>
  DRM_ERROR_REGISTRY[code];

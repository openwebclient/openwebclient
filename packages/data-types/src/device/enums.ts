import { createEnumGuard, freezeEnumValues } from '../enumGuard.ts';

/** Canonical device form-factor classes used for layout, input, and capability defaults. */
export const CLIENT_CLASS = /*#__PURE__*/ Object.freeze({
  BROWSER: 'browser',
  SMART_TV: 'smart-tv',
  CONSOLE: 'console',
} as const);

/** Union of canonical `CLIENT_CLASS` values. */
export type ClientClass = (typeof CLIENT_CLASS)[keyof typeof CLIENT_CLASS];

/** Ordered canonical client form-factor classes. */
export const CLIENT_CLASSES: readonly ClientClass[] = freezeEnumValues(CLIENT_CLASS);

/** Runtime type guard verifying whether a value is a canonical `ClientClass`. */
export const isClientClass = createEnumGuard(CLIENT_CLASSES);

/** Canonical deployed target device identifiers. */
export const DEPLOYED_DEVICE = /*#__PURE__*/ Object.freeze({
  DESKTOP_WEB: 'desktop-web',
  MOBILE_WEB: 'mobile-web',
  TIZEN: 'tizen',
  WEBOS: 'webos',
  VIDAA: 'vidaa',
  VIZIO: 'vizio',
  SKY: 'sky',
  TITANOS: 'titanos',
  FIREBOLT: 'firebolt',
  VEWD: 'vewd',
  FETCHTV: 'fetchtv',
  CLARO: 'claro',
  PLAYSTATION: 'playstation',
  XBOX: 'xbox',
} as const);

/** Union of canonical `DEPLOYED_DEVICE` values. */
export type DeployedDeviceValue = (typeof DEPLOYED_DEVICE)[keyof typeof DEPLOYED_DEVICE];

/** Ordered canonical deployed device identifiers. */
export const DEPLOYED_DEVICES: readonly DeployedDeviceValue[] = freezeEnumValues(DEPLOYED_DEVICE);

/** Runtime type guard verifying whether a value is a canonical `DeployedDeviceValue`. */
export const isDeployedDevice = createEnumGuard(DEPLOYED_DEVICES);

/** Canonical EME DRM key-system identifiers. */
export const DRM_KEY_SYSTEM = /*#__PURE__*/ Object.freeze({
  WIDEVINE: 'com.widevine.alpha',
  PLAYREADY: 'com.microsoft.playready',
  FAIRPLAY: 'com.apple.fps.1_0',
} as const);

/** Union of canonical `DRM_KEY_SYSTEM` values. */
export type DrmKeySystem = (typeof DRM_KEY_SYSTEM)[keyof typeof DRM_KEY_SYSTEM];

/** Ordered canonical EME DRM key-system identifiers. */
export const DRM_KEY_SYSTEMS: readonly DrmKeySystem[] = freezeEnumValues(DRM_KEY_SYSTEM);

/** Runtime type guard verifying whether a value is a canonical `DrmKeySystem`. */
export const isDrmKeySystem = createEnumGuard(DRM_KEY_SYSTEMS);

/** Canonical lifecycle statuses for async device-info probes. */
export const FETCH_DEVICE_INFO_STATUS = /*#__PURE__*/ Object.freeze({
  IDLE: 'idle',
  LOADING: 'loading',
  SUCCEEDED: 'succeeded',
  FAILED: 'failed',
} as const);

/** Union of canonical `FETCH_DEVICE_INFO_STATUS` values. */
export type FetchDeviceInfoStatusValue =
  (typeof FETCH_DEVICE_INFO_STATUS)[keyof typeof FETCH_DEVICE_INFO_STATUS];

/** Ordered canonical device-info probe statuses. */
export const FETCH_DEVICE_INFO_STATUSES: readonly FetchDeviceInfoStatusValue[] = freezeEnumValues(
  FETCH_DEVICE_INFO_STATUS,
);

/** Default streaming video bitrate cap in kbps when a device profile does not specify one. */
export const DEFAULT_MAX_BITRATE_KBPS = 12_000;

/** Runtime type guard verifying whether a value is a canonical `FetchDeviceInfoStatusValue`. */
export const isFetchDeviceInfoStatus = createEnumGuard(FETCH_DEVICE_INFO_STATUSES);

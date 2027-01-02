import {
  CLIENT_CLASS,
  DEPLOYED_DEVICE,
  DRM_KEY_SYSTEM,
  FETCH_DEVICE_INFO_STATUS,
  isClientClass,
  isDeployedDevice,
} from '@openwebclient/data-types/device';

/** Broad client form-factor classes used to steer input and layout capability profiles. */
export const CLIENT_CLASSES = CLIENT_CLASS;

/** Canonical target identifiers for all 14 supported browser, Smart TV, and console runtimes. */
export const DeployedDevice = DEPLOYED_DEVICE;

/** Frozen alias of `DeployedDevice` preserved for target-key lookup parity. */
export const DeployedDeviceKey = /*#__PURE__*/ Object.freeze({ ...DEPLOYED_DEVICE });

export { isClientClass, isDeployedDevice };

/** Lowercase user-agent substrings quarantined to `platform/` target detection probes. */
export const DeviceUserAgent = Object.freeze({
  TIZEN_BASE: 'tizen',
  TIZEN_4_DOT_0: 'tizen 4.0',
  TIZEN_3: 'tizen 3',
  WEBOS_BASE: 'webos',
  WEB0S_ALT: 'web0s',
  VIDAA_BASE: 'vidaa',
  HISENSE_BASE: 'hisense',
  VIZIO_BASE: 'vizio',
  SKY_BASE: 'sky',
  TITANOS_BASE: 'titanos',
  FIREBOLT_BASE: 'firebolt',
  VEWD_BASE: 'vewd',
  FETCHTV_BASE: 'fetchtv',
  CLARO_BASE: 'claro',
  PLAYSTATION_BASE: 'playstation',
  PS4: 'ps4',
  PS5: 'ps5',
  XBOX_BASE: 'xbox',
  MOBILE: 'mobi',
  ANDROID: 'android',
  IPHONE: 'iphone',
  IPAD: 'ipad',
} as const);

/** Standard EME DRM key-system identifiers supported across browser and living-room targets. */
export const DRM = DRM_KEY_SYSTEM;

/** Runtime OEM Web API namespace identifiers mapped to each deployed device target. */
export const WebAPIEnum = Object.freeze({
  BROWSER: 'browser',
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

/** Lifecycle status values for asynchronous device-capability discovery in store slices. */
export const FetchDeviceInfoStatus = FETCH_DEVICE_INFO_STATUS;

import { CLIENT_CLASSES } from '#device-profiles/enums';
import { initialDeviceInfoState } from '#device-profiles/state/initialState';
import type {
  DeviceContext,
  DeviceContextOptions,
  DeviceDetectionProbe,
  VideoCapabilityProfile,
} from '@openwebclient/data-types/device';
import { readNavigatorUserAgent } from '../../platform/index.ts';
import { getScreenSize } from './getScreenSize.ts';

type DeviceContextOverrides = Partial<DeviceContext> & {
  readonly label: string;
  readonly manufacturer: string;
  readonly currentWebAPI: DeviceContext['currentWebAPI'];
  readonly videoCapabilityProfile: VideoCapabilityProfile;
};

/** Checks whether a detection probe matches a deployed device key or any user-agent substring. */
export const hasDeviceKeyOrUserAgent = (
  { deployedDeviceKey = '', userAgent = '' }: DeviceDetectionProbe,
  expectedKey: string,
  ...uaTokens: readonly string[]
): boolean => {
  if (deployedDeviceKey === expectedKey) return true;
  const ua = String(userAgent || readNavigatorUserAgent()).toLowerCase();
  return uaTokens.some((token) => ua.includes(token));
};

/** Builds a `DeviceContext` merging initial state, screen dimensions, and device-specific overrides. */
export const buildDeviceContext = (
  options: DeviceContextOptions,
  device: DeviceContext['targetId'],
  overrides: DeviceContextOverrides,
): DeviceContext => {
  const screenSize = getScreenSize(options.runtimeGlobal);
  return {
    ...initialDeviceInfoState.deviceContext,
    targetId: device,
    deployedInstance: device,
    type: device,
    screenWidth: screenSize.width,
    screenHeight: screenSize.height,
    playbackProfile: overrides.videoCapabilityProfile,
    ...overrides,
  };
};

/** Builds a Smart TV `DeviceContext` with spatial/keyboard defaults. */
export const buildTvDeviceContext = (
  options: DeviceContextOptions,
  device: DeviceContext['targetId'],
  overrides: DeviceContextOverrides,
): DeviceContext =>
  buildDeviceContext(options, device, {
    clientClass: CLIENT_CLASSES.SMART_TV,
    inputModalities: ['spatial', 'keyboard'],
    supportsPointer: false,
    supportsTouch: false,
    supportsGamepad: false,
    requiresVirtualKeyboard: true,
    isNativeKeyboardPresent: false,
    ...overrides,
  });

/** Builds a Game Console `DeviceContext` with gamepad/spatial/keyboard defaults. */
export const buildConsoleDeviceContext = (
  options: DeviceContextOptions,
  device: DeviceContext['targetId'],
  overrides: DeviceContextOverrides,
): DeviceContext =>
  buildDeviceContext(options, device, {
    clientClass: CLIENT_CLASSES.CONSOLE,
    inputModalities: ['gamepad', 'spatial', 'keyboard'],
    supportsPointer: false,
    supportsTouch: false,
    supportsGamepad: true,
    requiresVirtualKeyboard: true,
    isNativeKeyboardPresent: false,
    ...overrides,
  });

export type DeviceContextBuilder = (
  options: DeviceContextOptions,
  device: DeviceContext['targetId'],
  overrides: DeviceContextOverrides,
) => DeviceContext;

/** Creates a `getDeviceContext` factory bound to a context builder, target device, and static overrides. */
export const createDeviceContextGetter = (
  builder: DeviceContextBuilder,
  device: DeviceContext['targetId'],
  overrides: DeviceContextOverrides,
): ((options?: DeviceContextOptions) => DeviceContext) =>
  (options: DeviceContextOptions = {}): DeviceContext =>
    builder(options, device, overrides);

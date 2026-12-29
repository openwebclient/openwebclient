import {
  CLIENT_CLASSES,
  DRM,
  DeployedDevice,
  DeployedDeviceKey,
  DeviceUserAgent,
  WebAPIEnum,
} from '#device-profiles/enums';
import { CONSOLE_VIDEO_CAPABILITY_PROFILE } from '#device-profiles/constants/device';
import { initialDeviceInfoState } from '#device-profiles/state/initialState';
import type { DeviceContext, DeviceContextOptions, DeviceDetectionProbe } from '@openwebclient/data-types/device';
import { getScreenSize } from '../default/getScreenSize.ts';
import { readNavigatorUserAgent } from '../../platform/index.ts';

export const getIsPlayStationDevice = ({
  deployedDeviceKey = '',
  userAgent = '',
}: DeviceDetectionProbe = {}): boolean => {
  const ua = String(
    userAgent || readNavigatorUserAgent(),
  ).toLowerCase();
  return Boolean(
    deployedDeviceKey === DeployedDeviceKey.PLAYSTATION ||
      ua.includes(DeviceUserAgent.PLAYSTATION_BASE) ||
      ua.includes(DeviceUserAgent.PS5) ||
      ua.includes(DeviceUserAgent.PS4),
  );
};

export const getDeviceContext = (options: DeviceContextOptions = {}): DeviceContext => {
  const screenSize = getScreenSize(options.runtimeGlobal);
  return {
    ...initialDeviceInfoState.deviceContext,
    targetId: DeployedDevice.PLAYSTATION,
    deployedInstance: DeployedDevice.PLAYSTATION,
    label: 'Game Console (PlayStation)',
    manufacturer: 'Sony',
    type: DeployedDevice.PLAYSTATION,
    clientClass: CLIENT_CLASSES.CONSOLE,
    currentWebAPI: WebAPIEnum.PLAYSTATION,
    inputModalities: ['gamepad', 'spatial', 'keyboard'],
    supportsPointer: false,
    supportsTouch: false,
    supportsGamepad: true,
    requiresVirtualKeyboard: true,
    isNativeKeyboardPresent: false,
    safeAreaInsetPx: 40,
    gamepadButtonLabels: {
      confirm: 'Cross',
      back: 'Circle',
      tabPrev: 'L1',
      tabNext: 'R1',
    },
    screenWidth: screenSize.width,
    screenHeight: screenSize.height,
    DRMs: [DRM.WIDEVINE, DRM.PLAYREADY],
    videoCapabilityProfile: CONSOLE_VIDEO_CAPABILITY_PROFILE,
    playbackProfile: CONSOLE_VIDEO_CAPABILITY_PROFILE,
  };
};

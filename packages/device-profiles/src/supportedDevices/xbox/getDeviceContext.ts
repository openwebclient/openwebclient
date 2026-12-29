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

export const getIsXboxDevice = ({
  deployedDeviceKey = '',
  userAgent = '',
}: DeviceDetectionProbe = {}): boolean =>
  Boolean(
    deployedDeviceKey === DeployedDeviceKey.XBOX ||
      String(userAgent || readNavigatorUserAgent())
        .toLowerCase()
        .includes(DeviceUserAgent.XBOX_BASE),
  );

export const getDeviceContext = (options: DeviceContextOptions = {}): DeviceContext => {
  const screenSize = getScreenSize(options.runtimeGlobal);
  const videoCapabilityProfile = Object.freeze({
    ...CONSOLE_VIDEO_CAPABILITY_PROFILE,
    drmSystems: [DRM.PLAYREADY, DRM.WIDEVINE],
  });
  return {
    ...initialDeviceInfoState.deviceContext,
    targetId: DeployedDevice.XBOX,
    deployedInstance: DeployedDevice.XBOX,
    label: 'Game Console (Xbox)',
    manufacturer: 'Microsoft',
    type: DeployedDevice.XBOX,
    clientClass: CLIENT_CLASSES.CONSOLE,
    currentWebAPI: WebAPIEnum.XBOX,
    inputModalities: ['gamepad', 'spatial', 'keyboard'],
    supportsPointer: false,
    supportsTouch: false,
    supportsGamepad: true,
    requiresVirtualKeyboard: true,
    isNativeKeyboardPresent: false,
    safeAreaInsetPx: 40,
    gamepadButtonLabels: {
      confirm: 'A',
      back: 'B',
      tabPrev: 'LB',
      tabNext: 'RB',
    },
    screenWidth: screenSize.width,
    screenHeight: screenSize.height,
    DRMs: [DRM.PLAYREADY, DRM.WIDEVINE],
    videoCapabilityProfile,
    playbackProfile: videoCapabilityProfile,
  };
};

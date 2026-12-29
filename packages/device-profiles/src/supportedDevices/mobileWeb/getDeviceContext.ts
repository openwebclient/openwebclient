import {
  CLIENT_CLASSES,
  DRM,
  DeployedDevice,
  DeployedDeviceKey,
  DeviceUserAgent,
  WebAPIEnum,
} from '#device-profiles/enums';
import { MOBILE_VIDEO_CAPABILITY_PROFILE } from '#device-profiles/constants/device';
import { initialDeviceInfoState } from '#device-profiles/state/initialState';
import type { DeviceContext, DeviceContextOptions, DeviceDetectionProbe } from '@openwebclient/data-types/device';
import { getScreenSize } from '../default/getScreenSize.ts';
import { readNavigatorUserAgent } from '../../platform/index.ts';

export const getIsMobileWebDevice = ({
  deployedDeviceKey = '',
  userAgent = '',
  maxTouchPoints = 0,
}: DeviceDetectionProbe = {}): boolean => {
  const ua = String(
    userAgent || readNavigatorUserAgent(),
  ).toLowerCase();
  return Boolean(
    deployedDeviceKey === DeployedDeviceKey.MOBILE_WEB ||
      ua.includes(DeviceUserAgent.MOBILE) ||
      ua.includes(DeviceUserAgent.ANDROID) ||
      ua.includes(DeviceUserAgent.IPHONE) ||
      ua.includes(DeviceUserAgent.IPAD) ||
      maxTouchPoints > 1,
  );
};

export const getDeviceContext = (options: DeviceContextOptions = {}): DeviceContext => {
  const screenSize = getScreenSize(options.runtimeGlobal);
  return {
    ...initialDeviceInfoState.deviceContext,
    targetId: DeployedDevice.MOBILE_WEB,
    deployedInstance: DeployedDevice.MOBILE_WEB,
    label: 'Mobile Browser',
    manufacturer: 'Mobile',
    type: DeployedDevice.MOBILE_WEB,
    clientClass: CLIENT_CLASSES.BROWSER,
    currentWebAPI: WebAPIEnum.BROWSER,
    inputModalities: ['touch', 'pointer', 'keyboard'],
    supportsPointer: true,
    supportsTouch: true,
    supportsGamepad: false,
    requiresVirtualKeyboard: false,
    isNativeKeyboardPresent: true,
    safeAreaInsetPx: 0,
    screenWidth: screenSize.width,
    screenHeight: screenSize.height,
    DRMs: [DRM.WIDEVINE, DRM.FAIRPLAY],
    videoCapabilityProfile: MOBILE_VIDEO_CAPABILITY_PROFILE,
    playbackProfile: MOBILE_VIDEO_CAPABILITY_PROFILE,
  };
};

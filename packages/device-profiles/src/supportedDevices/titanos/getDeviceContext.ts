import {
  CLIENT_CLASSES,
  DRM,
  DeployedDevice,
  DeployedDeviceKey,
  DeviceUserAgent,
  WebAPIEnum,
} from '#device-profiles/enums';
import { SMART_TV_VIDEO_CAPABILITY_PROFILE } from '#device-profiles/constants/device';
import { initialDeviceInfoState } from '#device-profiles/state/initialState';
import type { DeviceContext, DeviceContextOptions, DeviceDetectionProbe } from '@openwebclient/data-types/device';
import { getScreenSize } from '../default/getScreenSize.ts';
import { readNavigatorUserAgent } from '../../platform/index.ts';

export const getIsTitanOSDevice = ({
  deployedDeviceKey = '',
  userAgent = '',
}: DeviceDetectionProbe = {}): boolean =>
  Boolean(
    deployedDeviceKey === DeployedDeviceKey.TITANOS ||
      String(userAgent || readNavigatorUserAgent())
        .toLowerCase()
        .includes(DeviceUserAgent.TITANOS_BASE),
  );

export const getDeviceContext = (options: DeviceContextOptions = {}): DeviceContext => {
  const screenSize = getScreenSize(options.runtimeGlobal);
  const videoCapabilityProfile = Object.freeze({
    ...SMART_TV_VIDEO_CAPABILITY_PROFILE,
    maxBitrateKbps: 5500,
    drmSystems: [DRM.WIDEVINE],
  });
  return {
    ...initialDeviceInfoState.deviceContext,
    targetId: DeployedDevice.TITANOS,
    deployedInstance: DeployedDevice.TITANOS,
    label: 'Smart TV (TitanOS)',
    manufacturer: 'TitanOS',
    type: DeployedDevice.TITANOS,
    clientClass: CLIENT_CLASSES.SMART_TV,
    currentWebAPI: WebAPIEnum.TITANOS,
    inputModalities: ['spatial', 'keyboard'],
    supportsPointer: false,
    supportsTouch: false,
    supportsGamepad: false,
    requiresVirtualKeyboard: true,
    isNativeKeyboardPresent: false,
    safeAreaInsetPx: 32,
    backKeyCodes: [27, 8, 461],
    screenWidth: screenSize.width,
    screenHeight: screenSize.height,
    DRMs: [DRM.WIDEVINE],
    videoCapabilityProfile,
    playbackProfile: videoCapabilityProfile,
  };
};

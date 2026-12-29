import { SMART_TV_VIDEO_CAPABILITY_PROFILE } from '#src/constants/device';
import {
  CLIENT_CLASSES,
  DRM,
  DeployedDevice,
  WebAPIEnum,
} from '#src/enums';
import { initialDeviceInfoState } from '#src/state/initialState';
import type { DeviceContext, DeviceContextOptions } from '#src/types';
import { getScreenSize } from '../default/getScreenSize.ts';

export const getDeviceContext = (options: DeviceContextOptions = {}): DeviceContext => {
  const screenSize = getScreenSize(options.runtimeGlobal);
  return {
    ...initialDeviceInfoState.deviceContext,
    targetId: DeployedDevice.WEBOS,
    deployedInstance: DeployedDevice.WEBOS,
    label: 'Smart TV (webOS)',
    manufacturer: 'LG',
    type: DeployedDevice.WEBOS,
    clientClass: CLIENT_CLASSES.SMART_TV,
    currentWebAPI: WebAPIEnum.WEBOS,
    inputModalities: ['spatial', 'pointer', 'keyboard'],
    supportsPointer: true,
    supportsTouch: false,
    supportsGamepad: false,
    requiresVirtualKeyboard: true,
    isNativeKeyboardPresent: false,
    safeAreaInsetPx: 32,
    backKeyCodes: [461, 27, 8],
    screenWidth: screenSize.width,
    screenHeight: screenSize.height,
    DRMs: [DRM.WIDEVINE, DRM.PLAYREADY],
    videoCapabilityProfile: SMART_TV_VIDEO_CAPABILITY_PROFILE,
    playbackProfile: SMART_TV_VIDEO_CAPABILITY_PROFILE,
  };
};

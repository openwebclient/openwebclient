import { CLIENT_CLASSES, DRM, DeployedDevice, DeployedDeviceKey, DeviceUserAgent, WebAPIEnum } from '#device-profiles/enums';
import { MOBILE_VIDEO_CAPABILITY_PROFILE } from '#device-profiles/constants/device';
import type { DeviceContext, DeviceContextOptions, DeviceDetectionProbe } from '@openwebclient/data-types/device';
import { buildDeviceContext, hasDeviceKeyOrUserAgent } from '../default/createDeviceContext.ts';

export const getIsMobileWebDevice = (probe: DeviceDetectionProbe = {}): boolean =>
  (probe.maxTouchPoints ?? 0) > 1 ||
  hasDeviceKeyOrUserAgent(
    probe,
    DeployedDeviceKey.MOBILE_WEB,
    DeviceUserAgent.MOBILE,
    DeviceUserAgent.ANDROID,
    DeviceUserAgent.IPHONE,
    DeviceUserAgent.IPAD,
  );

export const getDeviceContext = (options: DeviceContextOptions = {}): DeviceContext =>
  buildDeviceContext(options, DeployedDevice.MOBILE_WEB, {
    label: 'Mobile Browser',
    manufacturer: 'Mobile',
    clientClass: CLIENT_CLASSES.BROWSER,
    currentWebAPI: WebAPIEnum.BROWSER,
    inputModalities: ['touch', 'pointer', 'keyboard'],
    supportsPointer: true,
    supportsTouch: true,
    supportsGamepad: false,
    requiresVirtualKeyboard: false,
    isNativeKeyboardPresent: true,
    safeAreaInsetPx: 0,
    DRMs: [DRM.WIDEVINE, DRM.FAIRPLAY],
    videoCapabilityProfile: MOBILE_VIDEO_CAPABILITY_PROFILE,
  });

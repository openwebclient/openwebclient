import { CLIENT_CLASSES, DRM, DeployedDevice, DeployedDeviceKey, DeviceUserAgent, WebAPIEnum } from '#device-profiles/enums';
import { CONSOLE_VIDEO_CAPABILITY_PROFILE } from '#device-profiles/constants/device';
import type { DeviceContext, DeviceContextOptions, DeviceDetectionProbe } from '@openwebclient/data-types/device';
import { buildDeviceContext, hasDeviceKeyOrUserAgent } from '../default/createDeviceContext.ts';

export const getIsXboxDevice = (probe: DeviceDetectionProbe = {}): boolean =>
  hasDeviceKeyOrUserAgent(probe, DeployedDeviceKey.XBOX, DeviceUserAgent.XBOX_BASE);

export const getDeviceContext = (options: DeviceContextOptions = {}): DeviceContext =>
  buildDeviceContext(options, DeployedDevice.XBOX, {
    label: 'Game Console (Xbox)',
    manufacturer: 'Microsoft',
    clientClass: CLIENT_CLASSES.CONSOLE,
    currentWebAPI: WebAPIEnum.XBOX,
    inputModalities: ['gamepad', 'spatial', 'keyboard'],
    supportsPointer: false,
    supportsTouch: false,
    supportsGamepad: true,
    requiresVirtualKeyboard: true,
    isNativeKeyboardPresent: false,
    safeAreaInsetPx: 40,
    gamepadButtonLabels: { confirm: 'A', back: 'B', tabPrev: 'LB', tabNext: 'RB' },
    DRMs: [DRM.PLAYREADY, DRM.WIDEVINE],
    videoCapabilityProfile: Object.freeze({
      ...CONSOLE_VIDEO_CAPABILITY_PROFILE,
      drmSystems: [DRM.PLAYREADY, DRM.WIDEVINE],
    }),
  });

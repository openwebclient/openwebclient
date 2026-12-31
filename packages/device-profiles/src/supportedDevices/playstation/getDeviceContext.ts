import { CLIENT_CLASSES, DRM, DeployedDevice, DeployedDeviceKey, DeviceUserAgent, WebAPIEnum } from '#device-profiles/enums';
import { CONSOLE_VIDEO_CAPABILITY_PROFILE } from '#device-profiles/constants/device';
import type { DeviceContext, DeviceContextOptions, DeviceDetectionProbe } from '@openwebclient/data-types/device';
import { buildDeviceContext, hasDeviceKeyOrUserAgent } from '../default/createDeviceContext.ts';

export const getIsPlayStationDevice = (probe: DeviceDetectionProbe = {}): boolean =>
  hasDeviceKeyOrUserAgent(
    probe,
    DeployedDeviceKey.PLAYSTATION,
    DeviceUserAgent.PLAYSTATION_BASE,
    DeviceUserAgent.PS5,
    DeviceUserAgent.PS4,
  );

export const getDeviceContext = (options: DeviceContextOptions = {}): DeviceContext =>
  buildDeviceContext(options, DeployedDevice.PLAYSTATION, {
    label: 'Game Console (PlayStation)',
    manufacturer: 'Sony',
    clientClass: CLIENT_CLASSES.CONSOLE,
    currentWebAPI: WebAPIEnum.PLAYSTATION,
    inputModalities: ['gamepad', 'spatial', 'keyboard'],
    supportsPointer: false,
    supportsTouch: false,
    supportsGamepad: true,
    requiresVirtualKeyboard: true,
    isNativeKeyboardPresent: false,
    safeAreaInsetPx: 40,
    gamepadButtonLabels: { confirm: 'Cross', back: 'Circle', tabPrev: 'L1', tabNext: 'R1' },
    DRMs: [DRM.WIDEVINE, DRM.PLAYREADY],
    videoCapabilityProfile: CONSOLE_VIDEO_CAPABILITY_PROFILE,
  });

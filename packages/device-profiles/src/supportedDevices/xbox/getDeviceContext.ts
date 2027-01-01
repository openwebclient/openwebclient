import { DRM, DeployedDevice, DeployedDeviceKey, DeviceUserAgent, WebAPIEnum } from '#device-profiles/enums';
import { CONSOLE_VIDEO_CAPABILITY_PROFILE } from '#device-profiles/constants/device';
import type { DeviceDetectionProbe } from '@openwebclient/data-types/device';
import { buildConsoleDeviceContext, createDeviceContextGetter, hasDeviceKeyOrUserAgent } from '../default/createDeviceContext.ts';

export const getIsXboxDevice = (probe: DeviceDetectionProbe = {}): boolean =>
  hasDeviceKeyOrUserAgent(probe, DeployedDeviceKey.XBOX, DeviceUserAgent.XBOX_BASE);

export const getDeviceContext = createDeviceContextGetter(buildConsoleDeviceContext, DeployedDevice.XBOX, {
  label: 'Game Console (Xbox)',
  manufacturer: 'Microsoft',
  currentWebAPI: WebAPIEnum.XBOX,
  safeAreaInsetPx: 40,
  gamepadButtonLabels: { confirm: 'A', back: 'B', tabPrev: 'LB', tabNext: 'RB' },
  DRMs: [DRM.PLAYREADY, DRM.WIDEVINE],
  videoCapabilityProfile: Object.freeze({
    ...CONSOLE_VIDEO_CAPABILITY_PROFILE,
    drmSystems: [DRM.PLAYREADY, DRM.WIDEVINE],
  }),
});

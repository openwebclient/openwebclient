import { DRM, DeployedDevice, DeployedDeviceKey, DeviceUserAgent, WebAPIEnum } from '#device-profiles/enums';
import { SMART_TV_VIDEO_CAPABILITY_PROFILE } from '#device-profiles/constants/device';
import type { DeviceContext, DeviceContextOptions, DeviceDetectionProbe } from '@openwebclient/data-types/device';
import { buildTvDeviceContext, hasDeviceKeyOrUserAgent } from '../default/createDeviceContext.ts';

export const getIsTitanOSDevice = (probe: DeviceDetectionProbe = {}): boolean =>
  hasDeviceKeyOrUserAgent(probe, DeployedDeviceKey.TITANOS, DeviceUserAgent.TITANOS_BASE);

export const getDeviceContext = (options: DeviceContextOptions = {}): DeviceContext =>
  buildTvDeviceContext(options, DeployedDevice.TITANOS, {
    label: 'Smart TV (TitanOS)',
    manufacturer: 'TitanOS',
    currentWebAPI: WebAPIEnum.TITANOS,
    safeAreaInsetPx: 32,
    backKeyCodes: [27, 8, 461],
    DRMs: [DRM.WIDEVINE],
    videoCapabilityProfile: Object.freeze({
      ...SMART_TV_VIDEO_CAPABILITY_PROFILE,
      maxBitrateKbps: 5500,
      drmSystems: [DRM.WIDEVINE],
    }),
  });

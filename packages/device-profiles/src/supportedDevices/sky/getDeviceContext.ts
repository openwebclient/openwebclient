import { DRM, DeployedDevice, DeployedDeviceKey, DeviceUserAgent, WebAPIEnum } from '#device-profiles/enums';
import { SMART_TV_VIDEO_CAPABILITY_PROFILE } from '#device-profiles/constants/device';
import type { DeviceContext, DeviceContextOptions, DeviceDetectionProbe } from '@openwebclient/data-types/device';
import { buildTvDeviceContext, hasDeviceKeyOrUserAgent } from '../default/createDeviceContext.ts';

export const getIsSkyDevice = (probe: DeviceDetectionProbe = {}): boolean =>
  hasDeviceKeyOrUserAgent(probe, DeployedDeviceKey.SKY, DeviceUserAgent.SKY_BASE);

export const getDeviceContext = (options: DeviceContextOptions = {}): DeviceContext =>
  buildTvDeviceContext(options, DeployedDevice.SKY, {
    label: 'Set-Top / Smart TV (Sky)',
    manufacturer: 'Sky',
    currentWebAPI: WebAPIEnum.SKY,
    safeAreaInsetPx: 36,
    backKeyCodes: [27, 8],
    DRMs: [DRM.WIDEVINE, DRM.PLAYREADY],
    videoCapabilityProfile: Object.freeze({
      ...SMART_TV_VIDEO_CAPABILITY_PROFILE,
      maxBitrateKbps: 6500,
      bufferGoalSec: 14,
      gapJumpToleranceSec: 0.6,
    }),
  });

import { DRM, DeployedDevice, DeployedDeviceKey, DeviceUserAgent, WebAPIEnum } from '#device-profiles/enums';
import { LOW_SPEC_VIDEO_CAPABILITY_PROFILE } from '#device-profiles/constants/device';
import type { DeviceContext, DeviceContextOptions, DeviceDetectionProbe } from '@openwebclient/data-types/device';
import { buildTvDeviceContext, hasDeviceKeyOrUserAgent } from '../default/createDeviceContext.ts';

export const getIsVewdDevice = (probe: DeviceDetectionProbe = {}): boolean =>
  hasDeviceKeyOrUserAgent(probe, DeployedDeviceKey.VEWD, DeviceUserAgent.VEWD_BASE);

export const getDeviceContext = (options: DeviceContextOptions = {}): DeviceContext =>
  buildTvDeviceContext(options, DeployedDevice.VEWD, {
    label: 'Smart TV (Vewd OS)',
    manufacturer: 'Vewd',
    currentWebAPI: WebAPIEnum.VEWD,
    isAnOldDevice: true,
    safeAreaInsetPx: 36,
    backKeyCodes: [27, 8, 461],
    DRMs: [DRM.WIDEVINE, DRM.PLAYREADY],
    videoCapabilityProfile: Object.freeze({
      ...LOW_SPEC_VIDEO_CAPABILITY_PROFILE,
      maxBitrateKbps: 5500,
      bufferGoalSec: 12,
      gapJumpToleranceSec: 0.75,
    }),
  });

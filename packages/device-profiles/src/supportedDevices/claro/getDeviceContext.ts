import { DRM, DeployedDevice, DeployedDeviceKey, DeviceUserAgent, WebAPIEnum } from '#device-profiles/enums';
import { LOW_SPEC_VIDEO_CAPABILITY_PROFILE } from '#device-profiles/constants/device';
import type { DeviceDetectionProbe } from '@openwebclient/data-types/device';
import { buildTvDeviceContext, createDeviceContextGetter, hasDeviceKeyOrUserAgent } from '../default/createDeviceContext.ts';

export const getIsClaroDevice = (probe: DeviceDetectionProbe = {}): boolean =>
  hasDeviceKeyOrUserAgent(probe, DeployedDeviceKey.CLARO, DeviceUserAgent.CLARO_BASE);

export const getDeviceContext = createDeviceContextGetter(buildTvDeviceContext, DeployedDevice.CLARO, {
  label: 'Operator Set-Top Box (Claro)',
  manufacturer: 'Claro',
  currentWebAPI: WebAPIEnum.CLARO,
  isAnOldDevice: true,
  safeAreaInsetPx: 36,
  backKeyCodes: [27, 8],
  DRMs: [DRM.WIDEVINE, DRM.PLAYREADY],
  videoCapabilityProfile: Object.freeze({
    ...LOW_SPEC_VIDEO_CAPABILITY_PROFILE,
    maxBitrateKbps: 5500,
    bufferGoalSec: 12,
    gapJumpToleranceSec: 0.7,
  }),
});

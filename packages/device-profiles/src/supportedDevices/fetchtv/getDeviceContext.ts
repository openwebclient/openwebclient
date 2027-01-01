import { DRM, DeployedDevice, DeployedDeviceKey, DeviceUserAgent, WebAPIEnum } from '#device-profiles/enums';
import { SMART_TV_VIDEO_CAPABILITY_PROFILE } from '#device-profiles/constants/device';
import type { DeviceDetectionProbe } from '@openwebclient/data-types/device';
import { buildTvDeviceContext, createDeviceContextGetter, hasDeviceKeyOrUserAgent } from '../default/createDeviceContext.ts';

export const getIsFetchTvDevice = (probe: DeviceDetectionProbe = {}): boolean =>
  hasDeviceKeyOrUserAgent(probe, DeployedDeviceKey.FETCHTV, DeviceUserAgent.FETCHTV_BASE);

export const getDeviceContext = createDeviceContextGetter(buildTvDeviceContext, DeployedDevice.FETCHTV, {
  label: 'Set-Top Box (FetchTV)',
  manufacturer: 'FetchTV',
  currentWebAPI: WebAPIEnum.FETCHTV,
  safeAreaInsetPx: 36,
  backKeyCodes: [27, 8],
  DRMs: [DRM.WIDEVINE, DRM.PLAYREADY],
  videoCapabilityProfile: Object.freeze({
    ...SMART_TV_VIDEO_CAPABILITY_PROFILE,
    maxBitrateKbps: 6000,
    bufferGoalSec: 14,
    gapJumpToleranceSec: 0.65,
  }),
});

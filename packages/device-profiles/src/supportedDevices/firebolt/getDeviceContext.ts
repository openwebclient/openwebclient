import { DRM, DeployedDevice, DeployedDeviceKey, DeviceUserAgent, WebAPIEnum } from '#device-profiles/enums';
import { SMART_TV_VIDEO_CAPABILITY_PROFILE } from '#device-profiles/constants/device';
import type { DeviceContext, DeviceContextOptions, DeviceDetectionProbe } from '@openwebclient/data-types/device';
import { buildTvDeviceContext, hasDeviceKeyOrUserAgent } from '../default/createDeviceContext.ts';

export const getIsFireboltDevice = (probe: DeviceDetectionProbe = {}): boolean =>
  Boolean(probe.runtimeGlobal?.__firebolt) ||
  hasDeviceKeyOrUserAgent(probe, DeployedDeviceKey.FIREBOLT, DeviceUserAgent.FIREBOLT_BASE);

export const getDeviceContext = (options: DeviceContextOptions = {}): DeviceContext =>
  buildTvDeviceContext(options, DeployedDevice.FIREBOLT, {
    label: 'Set-Top / Smart TV (Firebolt / RDK)',
    manufacturer: 'Comcast / RDK',
    currentWebAPI: WebAPIEnum.FIREBOLT,
    safeAreaInsetPx: 40,
    backKeyCodes: [27, 8, 461],
    DRMs: [DRM.WIDEVINE, DRM.PLAYREADY],
    videoCapabilityProfile: Object.freeze({
      ...SMART_TV_VIDEO_CAPABILITY_PROFILE,
      maxBitrateKbps: 10000,
      bufferGoalSec: 18,
      gapJumpToleranceSec: 0.5,
    }),
  });

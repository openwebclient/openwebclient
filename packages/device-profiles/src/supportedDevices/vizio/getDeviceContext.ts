import { DRM, DeployedDevice, DeployedDeviceKey, DeviceUserAgent, WebAPIEnum } from '#device-profiles/enums';
import { SMART_TV_VIDEO_CAPABILITY_PROFILE } from '#device-profiles/constants/device';
import type {
  DeviceContext,
  DeviceContextOptions,
  DeviceDetectionProbe,
  RuntimeGlobalLike,
} from '@openwebclient/data-types/device';
import { readNavigatorUserAgent } from '../../platform/index.ts';
import { buildTvDeviceContext, hasDeviceKeyOrUserAgent } from '../default/createDeviceContext.ts';

export const getIsVizioAPIPresent = (
  runtimeGlobal: RuntimeGlobalLike | null | undefined = typeof window !== 'undefined' ? window : null,
): boolean => Boolean(runtimeGlobal?.VIZIO);

export const getIsVizioUserAgent = (userAgent?: string): boolean =>
  String(userAgent || readNavigatorUserAgent()).toLowerCase().includes(DeviceUserAgent.VIZIO_BASE);

export const getIsVizioDevice = (probe: DeviceDetectionProbe = {}): boolean =>
  getIsVizioAPIPresent(probe.runtimeGlobal) ||
  hasDeviceKeyOrUserAgent(probe, DeployedDeviceKey.VIZIO, DeviceUserAgent.VIZIO_BASE);

export const getDeviceContext = (options: DeviceContextOptions = {}): DeviceContext =>
  buildTvDeviceContext(options, DeployedDevice.VIZIO, {
    label: 'Smart TV (Vizio)',
    manufacturer: 'Vizio',
    currentWebAPI: WebAPIEnum.VIZIO,
    safeAreaInsetPx: 32,
    backKeyCodes: [27, 8],
    DRMs: [DRM.WIDEVINE],
    videoCapabilityProfile: Object.freeze({
      ...SMART_TV_VIDEO_CAPABILITY_PROFILE,
      maxBitrateKbps: 5000,
      drmSystems: [DRM.WIDEVINE],
    }),
  });

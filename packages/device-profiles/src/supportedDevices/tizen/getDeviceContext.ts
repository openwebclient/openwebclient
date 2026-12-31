import { LOW_SPEC_VIDEO_CAPABILITY_PROFILE, SMART_TV_VIDEO_CAPABILITY_PROFILE } from '#device-profiles/constants/device';
import { DRM, DeployedDevice, WebAPIEnum } from '#device-profiles/enums';
import type { DeviceContext, DeviceContextOptions } from '@openwebclient/data-types/device';
import { buildTvDeviceContext } from '../default/createDeviceContext.ts';
import { getIsTizen3UserAgent, getIsTizen4UserAgent } from './deviceDetection/userAgent.ts';
import { createTizenExitAppCallback } from './exitAppCallback.ts';

export const getDeviceContext = (options: DeviceContextOptions = {}): DeviceContext => {
  const isLegacyModel = getIsTizen3UserAgent(options.userAgent) || getIsTizen4UserAgent(options.userAgent);
  return buildTvDeviceContext(options, DeployedDevice.TIZEN, {
    label: 'Smart TV (Tizen)',
    manufacturer: 'Samsung',
    currentWebAPI: WebAPIEnum.TIZEN,
    isAnOldDevice: isLegacyModel,
    safeAreaInsetPx: 32,
    backKeyCodes: [10009, 27, 8],
    DRMs: [DRM.WIDEVINE, DRM.PLAYREADY],
    widevineCert: null,
    videoCapabilityProfile: isLegacyModel ? LOW_SPEC_VIDEO_CAPABILITY_PROFILE : SMART_TV_VIDEO_CAPABILITY_PROFILE,
    exitAppCallback: createTizenExitAppCallback(options.runtimeGlobal),
  });
};

import { LOW_SPEC_VIDEO_CAPABILITY_PROFILE } from '#device-profiles/constants/device';
import { DRM, DeployedDevice, WebAPIEnum } from '#device-profiles/enums';
import { buildTvDeviceContext, createDeviceContextGetter } from '../default/createDeviceContext.ts';

export const getDeviceContext = createDeviceContextGetter(buildTvDeviceContext, DeployedDevice.VIDAA, {
  label: 'Smart TV (VIDAA)',
  manufacturer: 'Hisense',
  currentWebAPI: WebAPIEnum.VIDAA,
  isAnOldDevice: true,
  safeAreaInsetPx: 32,
  backKeyCodes: [27, 8, 461],
  DRMs: [DRM.WIDEVINE],
  videoCapabilityProfile: LOW_SPEC_VIDEO_CAPABILITY_PROFILE,
});

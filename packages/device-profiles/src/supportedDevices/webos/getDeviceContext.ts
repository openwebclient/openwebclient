import { SMART_TV_VIDEO_CAPABILITY_PROFILE } from '#device-profiles/constants/device';
import { DRM, DeployedDevice, WebAPIEnum } from '#device-profiles/enums';
import { buildTvDeviceContext, createDeviceContextGetter } from '../default/createDeviceContext.ts';

export const getDeviceContext = createDeviceContextGetter(buildTvDeviceContext, DeployedDevice.WEBOS, {
  label: 'Smart TV (webOS)',
  manufacturer: 'LG',
  currentWebAPI: WebAPIEnum.WEBOS,
  inputModalities: ['spatial', 'pointer', 'keyboard'],
  supportsPointer: true,
  safeAreaInsetPx: 32,
  backKeyCodes: [461, 27, 8],
  DRMs: [DRM.WIDEVINE, DRM.PLAYREADY],
  videoCapabilityProfile: SMART_TV_VIDEO_CAPABILITY_PROFILE,
});

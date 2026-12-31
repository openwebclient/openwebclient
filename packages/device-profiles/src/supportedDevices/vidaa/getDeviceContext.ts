import { LOW_SPEC_VIDEO_CAPABILITY_PROFILE } from '#device-profiles/constants/device';
import { DRM, DeployedDevice, WebAPIEnum } from '#device-profiles/enums';
import type { DeviceContext, DeviceContextOptions } from '@openwebclient/data-types/device';
import { buildTvDeviceContext } from '../default/createDeviceContext.ts';

export const getDeviceContext = (options: DeviceContextOptions = {}): DeviceContext =>
  buildTvDeviceContext(options, DeployedDevice.VIDAA, {
    label: 'Smart TV (VIDAA)',
    manufacturer: 'Hisense',
    currentWebAPI: WebAPIEnum.VIDAA,
    isAnOldDevice: true,
    safeAreaInsetPx: 32,
    backKeyCodes: [27, 8, 461],
    DRMs: [DRM.WIDEVINE],
    videoCapabilityProfile: LOW_SPEC_VIDEO_CAPABILITY_PROFILE,
  });

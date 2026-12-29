import {
  CLIENT_CLASSES,
  DRM,
  DeployedDevice,
  DeployedDeviceKey,
  DeviceUserAgent,
  WebAPIEnum,
} from '#device-profiles/enums';
import { SMART_TV_VIDEO_CAPABILITY_PROFILE } from '#device-profiles/constants/device';
import { initialDeviceInfoState } from '#device-profiles/state/initialState';
import type {
  DeviceContext,
  DeviceContextOptions,
  DeviceDetectionProbe,
  RuntimeGlobalLike,
} from '@openwebclient/data-types/device';
import { getScreenSize } from '../default/getScreenSize.ts';
import { readNavigatorUserAgent } from '../../platform/index.ts';

export const getIsVizioAPIPresent = (
  runtimeGlobal: RuntimeGlobalLike | null | undefined =
    typeof window !== 'undefined' ? window : null,
): boolean => Boolean(runtimeGlobal?.VIZIO);

export const getIsVizioUserAgent = (userAgent?: string): boolean =>
  String(userAgent || readNavigatorUserAgent())
    .toLowerCase()
    .includes(DeviceUserAgent.VIZIO_BASE);

export const getIsVizioDevice = ({
  deployedDeviceKey = '',
  userAgent = '',
  runtimeGlobal,
}: DeviceDetectionProbe = {}): boolean =>
  Boolean(
    deployedDeviceKey === DeployedDeviceKey.VIZIO ||
      getIsVizioAPIPresent(runtimeGlobal) ||
      getIsVizioUserAgent(userAgent),
  );

export const getDeviceContext = (options: DeviceContextOptions = {}): DeviceContext => {
  const screenSize = getScreenSize(options.runtimeGlobal);
  const videoCapabilityProfile = Object.freeze({
    ...SMART_TV_VIDEO_CAPABILITY_PROFILE,
    maxBitrateKbps: 5000,
    drmSystems: [DRM.WIDEVINE],
  });
  return {
    ...initialDeviceInfoState.deviceContext,
    targetId: DeployedDevice.VIZIO,
    deployedInstance: DeployedDevice.VIZIO,
    label: 'Smart TV (Vizio)',
    manufacturer: 'Vizio',
    type: DeployedDevice.VIZIO,
    clientClass: CLIENT_CLASSES.SMART_TV,
    currentWebAPI: WebAPIEnum.VIZIO,
    inputModalities: ['spatial', 'keyboard'],
    supportsPointer: false,
    supportsTouch: false,
    supportsGamepad: false,
    requiresVirtualKeyboard: true,
    isNativeKeyboardPresent: false,
    safeAreaInsetPx: 32,
    backKeyCodes: [27, 8],
    screenWidth: screenSize.width,
    screenHeight: screenSize.height,
    DRMs: [DRM.WIDEVINE],
    videoCapabilityProfile,
    playbackProfile: videoCapabilityProfile,
  };
};

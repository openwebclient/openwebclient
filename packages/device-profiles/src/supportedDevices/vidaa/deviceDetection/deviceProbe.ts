import { DeployedDeviceKey } from '#device-profiles/enums';
import type { DeviceDetectionProbe } from '@openwebclient/data-types/device';
import { getIsVidaaAPIPresent } from './deviceAPI.ts';
import { getIsVidaaUserAgent } from './userAgent.ts';

export const getIsVidaaDevice = ({
  deployedDeviceKey = '',
  userAgent = '',
  runtimeGlobal,
}: DeviceDetectionProbe = {}): boolean =>
  Boolean(
    deployedDeviceKey === DeployedDeviceKey.VIDAA ||
      getIsVidaaAPIPresent(runtimeGlobal) ||
      getIsVidaaUserAgent(userAgent),
  );

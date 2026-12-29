import { DeployedDeviceKey } from '#device-profiles/enums';
import type { DeviceDetectionProbe } from '@openwebclient/data-types/device';
import { getIsWebOSAPIPresent } from './deviceAPI.ts';
import { getIsWebOSUserAgent } from './userAgent.ts';

export const getIsWebOSDevice = ({
  deployedDeviceKey = '',
  userAgent = '',
  runtimeGlobal,
}: DeviceDetectionProbe = {}): boolean =>
  Boolean(
    deployedDeviceKey === DeployedDeviceKey.WEBOS ||
      getIsWebOSAPIPresent(runtimeGlobal) ||
      getIsWebOSUserAgent(userAgent),
  );

import { DeployedDeviceKey } from '#src/enums';
import type { DeviceDetectionProbe } from '#src/types';
import { getIsTizenAPIPresent, getIsTizenWebAPIPresent } from './deviceAPI.ts';
import { getIsTizenUserAgent } from './userAgent.ts';

export const getIsTizenDevice = ({
  deployedDeviceKey = '',
  userAgent = '',
  runtimeGlobal,
}: DeviceDetectionProbe = {}): boolean =>
  Boolean(
    deployedDeviceKey === DeployedDeviceKey.TIZEN ||
      getIsTizenAPIPresent(runtimeGlobal) ||
      getIsTizenWebAPIPresent(runtimeGlobal) ||
      getIsTizenUserAgent(userAgent),
  );

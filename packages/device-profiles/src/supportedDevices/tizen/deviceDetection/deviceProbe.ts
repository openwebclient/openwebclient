import { DeployedDeviceKey } from '#device-profiles/enums';
import type { DeviceDetectionProbe } from '@openwebclient/data-types/device';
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

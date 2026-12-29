import { DeviceUserAgent } from '#device-profiles/enums';
import { readNavigatorUserAgent } from '../../../platform/index.ts';

export const getIsWebOSUserAgent = (userAgent?: string): boolean => {
  const ua = String(userAgent || readNavigatorUserAgent()).toLowerCase();
  return (
    ua.includes(DeviceUserAgent.WEBOS_BASE) ||
    ua.includes(DeviceUserAgent.WEB0S_ALT)
  );
};

import { DeviceUserAgent } from '#device-profiles/enums';
import { readNavigatorUserAgent } from '../../../platform/index.ts';

export const getIsVidaaUserAgent = (userAgent?: string): boolean => {
  const ua = String(userAgent || readNavigatorUserAgent()).toLowerCase();
  return (
    ua.includes(DeviceUserAgent.VIDAA_BASE) ||
    ua.includes(DeviceUserAgent.HISENSE_BASE)
  );
};

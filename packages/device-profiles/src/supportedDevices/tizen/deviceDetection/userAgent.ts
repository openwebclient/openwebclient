import { DeviceUserAgent } from '#device-profiles/enums';
import { readNavigatorUserAgent } from '../../../platform/index.ts';

const getNormalizedUserAgent = (userAgent?: string): string =>
  String(userAgent || readNavigatorUserAgent()).toLowerCase();

export const getIsTizenUserAgent = (userAgent?: string): boolean =>
  getNormalizedUserAgent(userAgent).includes(DeviceUserAgent.TIZEN_BASE);

export const getIsTizen3UserAgent = (userAgent?: string): boolean =>
  getNormalizedUserAgent(userAgent).includes(DeviceUserAgent.TIZEN_3);

export const getIsTizen4UserAgent = (userAgent?: string): boolean =>
  getNormalizedUserAgent(userAgent).includes(DeviceUserAgent.TIZEN_4_DOT_0);

import { registerDefaultVideoDriver } from '@openwebclient/media-core/driverRegistry';
import { createVideoElementDriver } from './createVideoElementDriver.ts';

export {
  createVideoElementDriver,
  type CreateVideoElementDriverOptions,
} from './createVideoElementDriver.ts';
export { createTizenAvPlayDriver } from './tizenAvPlayDriver.ts';
export type {
  TizenAvPlayApiLike,
  TizenAvPlayDriver,
  TizenAvPlayListener,
} from './types.ts';

/** Registers `createVideoElementDriver` as the active native playback driver for `<sbc-video-player>`. */
export const registerNativeVideoDriver = (): void => {
  registerDefaultVideoDriver(createVideoElementDriver);
};

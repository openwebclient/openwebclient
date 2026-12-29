import { registerDefaultVideoDriver } from '@openwebclient/media-core/driverRegistry';
import { createVideoElementDriver } from './createVideoElementDriver.ts';

export {
  createVideoElementDriver,
  type CreateVideoElementDriverOptions,
} from './createVideoElementDriver.ts';

/** Registers `createVideoElementDriver` as the active HTML5 playback driver for `<sbc-video-player>`. */
export const registerNativeVideoDriver = (): void => {
  registerDefaultVideoDriver(createVideoElementDriver);
};

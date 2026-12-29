import { initialDeviceInfoState } from '#src/state/initialState';
import type { DeviceContext, DeviceContextOptions } from '#src/types';
import { getScreenSize } from './getScreenSize.ts';
import { loadDeviceScripts } from './loadDeviceScripts.ts';

export const getDeviceContext = (options: DeviceContextOptions = {}): DeviceContext => {
  const screenSize = getScreenSize(options.runtimeGlobal);
  return {
    ...initialDeviceInfoState.deviceContext,
    screenWidth: screenSize.width,
    screenHeight: screenSize.height,
    loadDeviceScripts,
  };
};

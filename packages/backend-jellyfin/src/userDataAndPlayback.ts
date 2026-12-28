import type { JsonHttpRequest } from '@openwebclient/backend-contract/types';
import type { JellyfinAdapterState } from './authAndProfiles.ts';
import { createJellyfinPlayback } from './playback.ts';
import { createJellyfinUserData } from './userData.ts';

/** Composes Jellyfin `userData` and `playback` REST domain slices. */
export function createJellyfinUserDataAndPlayback(options: {
  request: JsonHttpRequest;
  state: JellyfinAdapterState;
  origin: string;
  buildDeviceProfile: () => Record<string, unknown>;
  getAuthHeader?: () => string;
}) {
  return {
    userData: createJellyfinUserData(options),
    playback: createJellyfinPlayback(options),
  };
}

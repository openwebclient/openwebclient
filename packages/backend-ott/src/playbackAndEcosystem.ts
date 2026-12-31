import type { DeviceContext } from '@openwebclient/data-types/device';
import { normalizeMediaItem, type RawMediaItemInput } from '@openwebclient/backend-contract';
import type { JsonHttpRequest } from '@openwebclient/data-types';
import { createStreamingOttPlayback } from './ottPlayback.ts';

export const createStreamingOttPlaybackAndEcosystem = ({
  request,
  deviceContext,
}: {
  request: JsonHttpRequest;
  deviceContext?: Pick<DeviceContext, 'playbackProfile'> | null;
}) => {
  return {
    playback: createStreamingOttPlayback({ request, ...(deviceContext !== undefined ? { deviceContext } : {}) }),

    liveTv: {
      async getChannels() {
        const data = await request<{ items?: RawMediaItemInput[] }>('GET', '/content/v2/live/channels');
        return (data.items || []).map(normalizeMediaItem);
      },
      async getGuide({ startIso, endIso }: { startIso?: string; endIso?: string } = {}) {
        const data = await request<{ programs?: unknown[] }>('GET', '/content/v2/live/schedule', {
          query: { start: startIso, end: endIso },
        });
        return data.programs || [];
      },
      async listTimers() {
        return [];
      },
      async scheduleTimer() {
        throw new Error('DVR recording timers are not supported by this OTT backend.');
      },
    },

    syncPlay: {
      async listGroups() {
        return [];
      },
      async createGroup() {
        throw new Error('SyncPlay watch parties are not supported by this OTT backend.');
      },
      async joinGroup() {
        throw new Error('SyncPlay watch parties are not supported by this OTT backend.');
      },
      async leaveGroup() {
        return { left: true };
      },
      async sendCommand() {
        throw new Error('SyncPlay watch parties are not supported by this OTT backend.');
      },
    },

    sessions: {
      async listRemoteSessions() {
        return [];
      },
      async sendRemoteCommand() {
        throw new Error('Remote session casting is not supported by this OTT backend.');
      },
    },

    downloads: {
      async requestOfflineEntitlement(itemId: string) {
        return request('POST', `/offline/v1/downloads/${encodeURIComponent(itemId)}/entitlement`);
      },
    },

    admin: {
      async getServerInfo() {
        return { provider: 'streaming-ott', managedCloud: true };
      },
      async triggerLibraryRefresh() {
        throw new Error('Server library refresh is not supported by managed OTT backends.');
      },
    },
  };
};

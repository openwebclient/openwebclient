import type { JsonHttpRequest } from '@openwebclient/data-types/backend';
import type { JellyfinAdapterState } from './authAndProfiles.ts';
import { createJellyfinAdminSlice } from './domains/admin.ts';
import { createJellyfinLiveTv } from './domains/liveBroadcast.ts';
import {
  createSyncPlayReconciler,
  reconcileSyncPlayState,
  type SyncPlayClockSnapshot,
  type SyncPlayReconcileConfig,
} from './syncPlayReconcile.ts';

const normalizeSyncPlayGroup = (v: unknown): { id: string; name?: string; [key: string]: unknown } | null => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const rawId = Reflect.get(v, 'id') ?? Reflect.get(v, 'GroupId') ?? Reflect.get(v, 'Id');
  return typeof rawId === 'string' ? { ...v, id: rawId } : null;
};

const normalizeRemoteSession = (
  v: unknown,
): { id: string; deviceName?: string; nowPlaying?: string | null; [key: string]: unknown } | null => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const rawId = Reflect.get(v, 'id') ?? Reflect.get(v, 'Id');
  return typeof rawId === 'string' ? { ...v, id: rawId } : null;
};

/** Creates Jellyfin `liveTv`, `syncPlay` (REST + reconciliation), `sessions`, `downloads`, and `admin` slices. */
export const createJellyfinEcosystem = ({
  request,
  state,
  origin,
}: {
  request: JsonHttpRequest;
  state: JellyfinAdapterState;
  origin: string;
}) => {
  const syncPlay = {
    async listGroups(): Promise<Array<{ id: string; name?: string; [key: string]: unknown }>> {
      const data = await request<unknown>('GET', '/SyncPlay/List');
      return Array.isArray(data)
        ? data.map(normalizeSyncPlayGroup).filter((item): item is { id: string; name?: string; [key: string]: unknown } => item !== null)
        : [];
    },
    async createGroup({ name }: { name: string }): Promise<{ id: string; name?: string; [key: string]: unknown }> {
      const res = await request<Record<string, unknown>>('POST', '/SyncPlay/New', { body: { GroupName: name } });
      return { id: String(res['GroupId'] ?? res['id'] ?? ''), name: String(res['GroupName'] ?? name), ...res };
    },
    async joinGroup({ groupId }: { groupId: string }): Promise<{ id: string; name?: string; [key: string]: unknown }> {
      const res = await request<Record<string, unknown>>('POST', '/SyncPlay/Join', { body: { GroupId: groupId } });
      return { id: String(res?.['GroupId'] ?? res?.['id'] ?? groupId), ...(res || {}) };
    },
    async leaveGroup() {
      return request('POST', '/SyncPlay/Leave');
    },
    async sendCommand({ groupId, command, positionSec }: { groupId?: string; command: string; positionSec?: number }): Promise<{ id: string; name?: string; [key: string]: unknown }> {
      let res: Record<string, unknown> | null = null;
      if (command === 'play') res = await request<Record<string, unknown>>('POST', '/SyncPlay/Unpause');
      else if (command === 'pause') res = await request<Record<string, unknown>>('POST', '/SyncPlay/Pause');
      else if (command === 'seek') {
        res = await request<Record<string, unknown>>('POST', '/SyncPlay/Seek', {
          body: { PositionTicks: Math.round((positionSec || 0) * 10_000_000) },
        });
      } else {
        throw new Error(`Unsupported SyncPlay command: ${command}`);
      }
      return { id: String(res?.['GroupId'] ?? res?.['id'] ?? groupId ?? ''), state: command, ...(res || {}) };
    },
    createReconciler: createSyncPlayReconciler,
    reconcileState: reconcileSyncPlayState,
    async recoverSession({
      groupId,
      clock,
      config,
    }: { groupId?: string | null; clock: SyncPlayClockSnapshot; config?: SyncPlayReconcileConfig }) {
      const groups = await syncPlay.listGroups();
      const reconciler = createSyncPlayReconciler({
        ...(groupId !== undefined ? { groupId } : {}),
        ...(config !== undefined ? { config } : {}),
      });
      return reconciler.syncFromGroupList(groups, clock);
    },
  };

  return {
    liveTv: createJellyfinLiveTv({ request, state, origin }),
    syncPlay,
    sessions: {
      async listRemoteSessions(): Promise<Array<{ id: string; deviceName?: string; nowPlaying?: string | null; [key: string]: unknown }>> {
        const data = await request<unknown>('GET', '/Sessions');
        return Array.isArray(data)
          ? data.map(normalizeRemoteSession).filter((item): item is { id: string; deviceName?: string; nowPlaying?: string | null; [key: string]: unknown } => item !== null)
          : [];
      },
      async sendRemoteCommand({ sessionId, command, itemId }: { sessionId: string; command: string; itemId?: string }) {
        if (command === 'playItem' && itemId) {
          return request('POST', `/Sessions/${encodeURIComponent(sessionId)}/Playing`, {
            query: { ItemIds: itemId, PlayCommand: 'PlayNow' },
          });
        }
        return request('POST', `/Sessions/${encodeURIComponent(sessionId)}/Playing/${encodeURIComponent(command)}`);
      },
    },
    downloads: {
      async requestOfflineEntitlement(itemId: string) {
        return {
          itemId,
          downloadUrl: `${origin}/Items/${encodeURIComponent(itemId)}/Download?api_key=${encodeURIComponent(state.accessToken || '')}`,
        };
      },
    },
    admin: createJellyfinAdminSlice(request),
  };
};

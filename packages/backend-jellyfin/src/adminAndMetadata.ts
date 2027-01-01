import type { JsonHttpRequest } from '@openwebclient/data-types/backend';
import type { JellyfinAdapterState } from './authAndProfiles.ts';
import type {
  JellyfinApiKeySummary,
  JellyfinCollectionCreateResult,
  JellyfinItemMetadataPatch,
  JellyfinRemoteSearchInfo,
  JellyfinRemoteSearchResult,
  JellyfinScheduledTaskSummary,
  JellyfinServerLogSummary,
  JellyfinStartupConfiguration,
  JellyfinUserSummary,
} from './domains/types.ts';

export type {
  JellyfinApiKeySummary,
  JellyfinCollectionCreateResult,
  JellyfinItemMetadataPatch,
  JellyfinRemoteSearchInfo,
  JellyfinRemoteSearchResult,
  JellyfinScheduledTaskSummary,
  JellyfinServerLogSummary,
  JellyfinStartupConfiguration,
  JellyfinUserSummary,
};

/** Extended Jellyfin REST surface for server administration, metadata editing, and setup wizard flows. */
export interface JellyfinAdminAndMetadataApi {
  readonly adminExtended: {
    listUsers(): Promise<ReadonlyArray<JellyfinUserSummary>>;
    listScheduledTasks(): Promise<ReadonlyArray<JellyfinScheduledTaskSummary>>;
    runScheduledTask(taskId: string): Promise<{ started: boolean; taskId: string }>;
    stopScheduledTask(taskId: string): Promise<{ stopped: boolean; taskId: string }>;
    listApiKeys(): Promise<ReadonlyArray<JellyfinApiKeySummary>>;
    createApiKey(appName: string): Promise<{ created: boolean; appName: string }>;
    revokeApiKey(key: string): Promise<{ revoked: boolean; key: string }>;
    listServerLogs(): Promise<ReadonlyArray<JellyfinServerLogSummary>>;
  };
  readonly metadata: {
    updateItem(itemId: string, patch: JellyfinItemMetadataPatch): Promise<{ updated: boolean; itemId: string }>;
    identifyItem(itemId: string, searchInfo: JellyfinRemoteSearchInfo): Promise<ReadonlyArray<JellyfinRemoteSearchResult>>;
    createCollection(name: string, itemIds?: ReadonlyArray<string>): Promise<JellyfinCollectionCreateResult>;
  };
  readonly wizard: {
    updateStartupConfiguration(config: JellyfinStartupConfiguration): Promise<{ saved: boolean }>;
    createInitialAdminUser(user: { name: string; password: string }): Promise<{ saved: boolean }>;
    completeStartupWizard(): Promise<{ completed: boolean }>;
  };
}

const normalizeSummaryArray = <T>(res: unknown): ReadonlyArray<T> =>
  (Array.isArray(res) ? res : []);

/**
 * Live Jellyfin Server REST mutations for the 8-tab Admin Console,
 * Metadata/Collections Editor, and 5-step First-Run Setup Wizard.
 */
export const createJellyfinAdminAndMetadata = ({
  request,
}: {
  request: JsonHttpRequest;
  state: JellyfinAdapterState;
}): JellyfinAdminAndMetadataApi => {
  return Object.freeze({
    adminExtended: {
      async listUsers() {
        return normalizeSummaryArray<JellyfinUserSummary>(await request<ReadonlyArray<JellyfinUserSummary>>('GET', '/Users'));
      },
      async listScheduledTasks() {
        return normalizeSummaryArray<JellyfinScheduledTaskSummary>(await request<ReadonlyArray<JellyfinScheduledTaskSummary>>('GET', '/ScheduledTasks'));
      },
      async runScheduledTask(taskId: string) {
        await request('POST', `/ScheduledTasks/Running/${encodeURIComponent(taskId)}`);
        return { started: true, taskId };
      },
      async stopScheduledTask(taskId: string) {
        await request('DELETE', `/ScheduledTasks/Running/${encodeURIComponent(taskId)}`);
        return { stopped: true, taskId };
      },
      async listApiKeys() {
        const res = await request<{ Items?: Array<JellyfinApiKeySummary> }>('GET', '/Auth/Keys');
        return Array.isArray(res?.Items) ? res.Items : [];
      },
      async createApiKey(appName: string) {
        await request('POST', '/Auth/Keys', { query: { app: appName } });
        return { created: true, appName };
      },
      async revokeApiKey(key: string) {
        await request('DELETE', '/Auth/Keys', { query: { key } });
        return { revoked: true, key };
      },
      async listServerLogs() {
        return normalizeSummaryArray<JellyfinServerLogSummary>(await request<ReadonlyArray<JellyfinServerLogSummary>>('GET', '/System/Logs'));
      },
    },

    metadata: {
      async updateItem(itemId: string, patch: JellyfinItemMetadataPatch) {
        await request('POST', `/Items/${encodeURIComponent(itemId)}`, { body: patch });
        return { updated: true, itemId };
      },
      async identifyItem(itemId: string, searchInfo: JellyfinRemoteSearchInfo) {
        const res = await request<ReadonlyArray<JellyfinRemoteSearchResult>>('POST', '/Items/RemoteSearch/Movie', {
          body: { ItemId: itemId, SearchInfo: searchInfo },
        });
        return normalizeSummaryArray<JellyfinRemoteSearchResult>(res);
      },
      async createCollection(name: string, itemIds: ReadonlyArray<string> = []) {
        return request<JellyfinCollectionCreateResult>('POST', '/Collections', {
          query: { Name: name, Ids: itemIds.join(',') },
        });
      },
    },

    wizard: {
      async updateStartupConfiguration(config: JellyfinStartupConfiguration) {
        await request('POST', '/Startup/Configuration', { body: config });
        return { saved: true };
      },
      async createInitialAdminUser(user: { name: string; password: string }) {
        await request('POST', '/Startup/User', { body: { Name: user.name, Password: user.password } });
        return { saved: true };
      },
      async completeStartupWizard() {
        await request('POST', '/Startup/Complete');
        return { completed: true };
      },
    },
  });
};

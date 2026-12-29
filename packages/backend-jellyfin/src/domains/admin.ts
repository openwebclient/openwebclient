import type { JsonHttpRequest } from '@openwebclient/data-types/backend';

const toRecordArray = (res: unknown): Array<Record<string, unknown>> => {
  if (!Array.isArray(res)) return [];
  return res.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object' && !Array.isArray(item)));
};

/** Creates the Jellyfin `admin` domain slice for server info, library scans, and scheduled tasks. */
export const createJellyfinAdminSlice = (request: JsonHttpRequest) => {
  return {
    async getServerInfo() {
      return request('GET', '/System/Info');
    },
    async getPublicServerInfo() {
      return request('GET', '/System/Info/Public');
    },
    async triggerLibraryRefresh() {
      await request('POST', '/Library/Refresh');
      return { refreshStarted: true };
    },
    async triggerLibraryScan(libraryId?: string) {
      if (libraryId) {
        await request('POST', `/Items/${encodeURIComponent(libraryId)}/Refresh`, { query: { Recursive: true } });
        return { refreshStarted: true, libraryId };
      }

      await request('POST', '/Library/Refresh');
      return { refreshStarted: true, libraryId: null };
    },
    async listVirtualFolders() {
      return toRecordArray(await request<unknown>('GET', '/Library/VirtualFolders'));
    },
    async listScheduledTasks() {
      return toRecordArray(await request<unknown>('GET', '/ScheduledTasks'));
    },
    async runScheduledTask(taskId: string) {
      await request('POST', `/ScheduledTasks/Running/${encodeURIComponent(taskId)}`);
      return { started: true, taskId };
    },
    async stopScheduledTask(taskId: string) {
      await request('DELETE', `/ScheduledTasks/Running/${encodeURIComponent(taskId)}`);
      return { stopped: true, taskId };
    },
    async getActivityLog(limit = 25) {
      const res = await request<{ Items?: Array<Record<string, unknown>> }>('GET', '/System/ActivityLog/Entries', {
        query: { Limit: limit },
      });
      return Array.isArray(res?.Items) ? res.Items : [];
    },
  };
};

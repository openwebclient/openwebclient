import type { JsonHttpRequest, ProfileRecord } from '@openwebclient/backend-contract/types';
import type { StreamingOttState } from './authAndProfiles.ts';

/** Creates the Streaming OTT multi-profile CRUD domain slice. */
export function createStreamingOttProfiles({
  request,
  state,
}: {
  request: JsonHttpRequest;
  state: StreamingOttState;
}) {
  return {
    async list(): Promise<ProfileRecord[]> {
      const data = await request<{ profiles?: ProfileRecord[] }>(
        'GET',
        '/accounts/v1/me/multiprofiles',
      );
      return Array.isArray(data?.profiles) ? data.profiles : [];
    },
    async select(profileId: string) {
      state.activeProfileId = profileId;
      await request(
        'POST',
        `/accounts/v1/me/multiprofiles/${encodeURIComponent(profileId)}/activate`,
      );
      return { activeProfileId: profileId };
    },
    async upsert(profile: ProfileRecord) {
      if (profile.id) {
        return request(
          'PATCH',
          `/accounts/v1/me/multiprofiles/${encodeURIComponent(profile.id)}`,
          { body: profile },
        );
      }
      return request('POST', '/accounts/v1/me/multiprofiles', { body: profile });
    },
    async remove(profileId: string) {
      await request(
        'DELETE',
        `/accounts/v1/me/multiprofiles/${encodeURIComponent(profileId)}`,
      );
      return { removed: profileId };
    },
  };
}

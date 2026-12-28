import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  FEDERATED_SOCIAL_CAPABILITY,
  isFederatedSocialExtension,
  type FederatedSocialExtension,
} from '../federatedSocial.ts';

describe('L1 FederatedSocialExtension (#169)', () => {
  it('validates FederatedSocialExtension for instance discovery, comments, and federation follows', async () => {
    const ext: FederatedSocialExtension = {
      async getInstanceMetadata() {
        return {
          domain: 'video.example.invalid',
          name: 'OpenMedia Node',
          software: 'peertube',
          version: '6.0.0',
          federationEnabled: true,
          supportsActivityPub: true,
        };
      },
      async listChannels() {
        return [{ id: 'c1', handle: '@cinema@video.example.invalid', displayName: 'Cinema', host: 'video.example.invalid', followerCount: 42 }];
      },
      async listComments() { return []; },
      async postComment(targetId, body) {
        return { id: 'cm-1', targetId, authorHandle: '@viewer@video.example.invalid', body, createdAt: '2026-01-01T00:00:00Z' };
      },
      async followChannel(targetHandle) {
        return { actorHandle: '@viewer@video.example.invalid', targetHandle, state: 'following' };
      },
      async unfollowChannel(targetHandle) {
        return { actorHandle: '@viewer@video.example.invalid', targetHandle, state: 'unfollowed' };
      },
    };

    assert.equal(FEDERATED_SOCIAL_CAPABILITY, 'federatedSocial');
    assert.equal(isFederatedSocialExtension(ext), true);
    assert.equal((await ext.getInstanceMetadata()).supportsActivityPub, true);
    assert.equal((await ext.followChannel('@cinema@video.example.invalid')).state, 'following');
    assert.equal(isFederatedSocialExtension({}), false);
  });
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  FEDERATED_SOCIAL_CAPABILITY,
  getL1Extension,
  hasL1Capability,
  VOD_LIBRARY_CAPABILITY,
  type VodLibraryExtension,
} from '../index.ts';

describe('L1 capability guards (#169)', () => {
  const vodSlice: VodLibraryExtension = {
    async getSeries() { return null; },
    async getSeasons() { return []; },
    async getEpisodes() { return []; },
    async getTrickplay() { return null; },
    async getMediaSegments() { return []; },
    async getPlayState(itemId) { return { itemId, positionSec: 0, played: false, isFavorite: false, playCount: 0 }; },
    async updatePlayState(itemId) { return { itemId, positionSec: 0, played: false, isFavorite: false, playCount: 0 }; },
  };

  it('checks L1 capabilities via declarative flags or validated l1 slices', () => {
    const adapter = {
      capabilities: { vodLibrary: true, federatedSocial: false },
      l1: { vodLibrary: vodSlice },
    };

    assert.equal(hasL1Capability(adapter, VOD_LIBRARY_CAPABILITY), true);
    assert.equal(hasL1Capability(adapter, FEDERATED_SOCIAL_CAPABILITY), false);
    assert.equal(getL1Extension(adapter, VOD_LIBRARY_CAPABILITY), vodSlice);
    assert.equal(getL1Extension(adapter, FEDERATED_SOCIAL_CAPABILITY), null);
    assert.equal(hasL1Capability({ l1: { vodLibrary: vodSlice } }, VOD_LIBRARY_CAPABILITY), true);
    assert.equal(hasL1Capability(null, VOD_LIBRARY_CAPABILITY), false);
    assert.equal(getL1Extension({ capabilities: { vodLibrary: true }, l1: {} }, VOD_LIBRARY_CAPABILITY), null);
  });
});

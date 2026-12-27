import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createStreamKeepAlivePlugin,
  createWatchHistoryPlugin,
} from '#all/media';

describe('media umbrella plugins', () => {
  it('should enforce Tier-A TypeError validation when required factory config keys are omitted', () => {
    assert.throws(() => Reflect.apply(createWatchHistoryPlugin, undefined, [{}]), TypeError);
    assert.throws(() => Reflect.apply(createStreamKeepAlivePlugin, undefined, [{}]), TypeError);
  });
});

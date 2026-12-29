import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  getCachedWorkbenchRouteRenderer,
  loadWorkbenchRouteRenderer,
} from '../lazyRouteLoaders.ts';
import type { WorkbenchViewId } from '../../shared/index.ts';

describe('workbench/lazyRouteLoaders', () => {
  it('keeps home cached synchronously and dynamically loads and caches every lazy route view', async () => {
    assert.equal(typeof getCachedWorkbenchRouteRenderer('home'), 'function');

    const lazyViews: ReadonlyArray<WorkbenchViewId> = [
      'browse', 'live-tv', 'open-media', 'comics', 'reader', 'details', 'library',
      'player', 'search', 'watchlist', 'profiles', 'settings',
      'libraries', 'music', 'photos', 'downloads', 'history', 'lists', 'calendar',
      'cast', 'community', 'syncplay', 'live-countdown', 'end-slate',
      'auth', 'profile-customize', 'plans', 'onboarding', 'migration', 'soft-register',
      'tos', 'servers', 'admin', 'wizard', 'metadata', 'force-update', 'session-expired', 'error',
    ];

    for (const view of lazyViews) {
      const [first, second] = await Promise.all([
        loadWorkbenchRouteRenderer(view),
        loadWorkbenchRouteRenderer(view),
      ]);
      assert.equal(typeof first, 'function', `renderer for ${view}`);
      assert.equal(first, second);
      assert.equal(getCachedWorkbenchRouteRenderer(view), first);
    }
  });
});

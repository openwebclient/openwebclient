import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  resolveMatchedWorkbenchRoute,
  WORKBENCH_NAV_ITEMS,
  WORKBENCH_ROUTES,
} from '../routes.ts';

describe('workbench/routes', () => {
  it('maps every canonical URL 1:1 to a view and direct renderer without legacy aliases', () => {
    assert.equal(WORKBENCH_ROUTES.length, 13);
    const paths = WORKBENCH_ROUTES.map((r) => r.path);
    assert.ok(paths.includes('/open-media'));
    assert.ok(paths.includes('/comics'));
    assert.ok(paths.includes('/library/:category'));
    assert.ok(paths.includes('/player/:id'));
    assert.equal(paths.includes('/source'), false);
    assert.equal(paths.includes('/books'), false);
    assert.equal(paths.includes('/watch/:id'), false);
    assert.equal(paths.includes('/items/:id'), false);

    assert.ok(WORKBENCH_NAV_ITEMS.some((n) => n.path === '/open-media' && n.label === 'Open Media'));
    assert.ok(WORKBENCH_NAV_ITEMS.some((n) => n.path === '/comics' && n.label === 'Comics & Manga'));

    assert.equal(resolveMatchedWorkbenchRoute(null).view, 'home');
    assert.equal(resolveMatchedWorkbenchRoute({ path: '/library/:category', view: 'library' }).view, 'library');
    assert.equal(resolveMatchedWorkbenchRoute({ path: '/unknown', view: 'comics' }).view, 'comics');
    assert.equal(resolveMatchedWorkbenchRoute({ path: '/unknown' }).view, 'home');
  });
});

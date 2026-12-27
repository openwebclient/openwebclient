import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createClientRouter as sharedCreateClientRouter,
  matchRoutePattern as sharedMatchRoutePattern,
  parseQuery as sharedParseQuery,
  type RouteDefinition,
} from '@build-once-spa/client-router';
import { createClientRouter as rootCreateClientRouter } from '#core/index';
import {
  createClientRouter as routerCreateClientRouter,
  matchRoutePattern as routerMatchRoutePattern,
  parseQuery as routerParseQuery,
} from '#core/router/index';
import { createClientRouter as deepCreateClientRouter } from '#core/router/createClientRouter';
import { createDeepLinkCoordinator } from '#core/router/deepLinkCoordinator';
import { matchRoutePattern as deepMatchRoutePattern, parseQuery as deepParseQuery } from '#core/router/routeMatcher';

describe('shared @build-once-spa/client-router compatibility', () => {
  it('re-exports the shared router, matcher, and query helpers from every legacy entrypoint', () => {
    assert.equal(deepCreateClientRouter, sharedCreateClientRouter);
    assert.equal(routerCreateClientRouter, sharedCreateClientRouter);
    assert.equal(rootCreateClientRouter, sharedCreateClientRouter);
    assert.equal(deepMatchRoutePattern, sharedMatchRoutePattern);
    assert.equal(routerMatchRoutePattern, sharedMatchRoutePattern);
    assert.equal(deepParseQuery, sharedParseQuery);
    assert.equal(routerParseQuery, sharedParseQuery);
    assert.deepEqual(
      deepParseQuery('?tab=episodes&t=42&label=hello+world'),
      sharedParseQuery('?tab=episodes&t=42&label=hello+world'),
    );
  });

  it('keeps deep-link coordinator consuming the shared ClientRouter contract', () => {
    const routes: ReadonlyArray<RouteDefinition<'home' | 'player'>> = [
      { path: '/', view: 'home' },
      { path: '/watch/:id', view: 'player' },
    ];
    const router = deepCreateClientRouter({
      routes,
      runtimeGlobal: { location: { protocol: 'https:', pathname: '/', search: '' } },
    });
    const coordinator = createDeepLinkCoordinator();
    assert.equal(coordinator.capture('/watch/ep-1?t=42')?.targetPath, '/watch/ep-1?t=42');
    assert.equal(coordinator.applyToRouter(router, { authenticated: true }), '/watch/ep-1?t=42');
    assert.equal(router.getCurrent().path, '/watch/ep-1');
    assert.equal(router.getCurrent().params['id'], 'ep-1');
    assert.equal(router.getCurrent().query['t'], '42');
    assert.equal(router.getCurrent().matched?.['view'], 'player');
  });
});

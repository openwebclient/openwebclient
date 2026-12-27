import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { matchRoutePattern, parseQuery } from '#core/router/routeMatcher';

describe('routeMatcher', () => {
  it('should parse query strings and match static, parameterized, and wildcard routes', () => {
    assert.deepEqual(parseQuery('?tab=episodes&t=42'), { tab: 'episodes', t: '42' });
    assert.deepEqual(parseQuery(null), {});

    const routes = [
      { path: '/', view: 'home' },
      { path: '/watch/:id', view: 'player' },
      { path: '*', view: 'not-found' },
    ];
    assert.equal(matchRoutePattern(routes, '/').matched?.['view'], 'home');
    const watch = matchRoutePattern(routes, '/watch/ep%201/');
    assert.equal(watch.matched?.['view'], 'player');
    assert.equal(watch.params['id'], 'ep 1');

    const fallback = matchRoutePattern(routes, '/unknown/path');
    assert.equal(fallback.matched?.['view'], 'not-found');
    assert.equal(fallback.params['wildcard'], '/unknown/path');
  });
});

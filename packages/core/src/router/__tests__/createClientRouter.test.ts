import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '#core/eventBus';
import { createClientRouter } from '#core/router/createClientRouter';

describe('createClientRouter', () => {
  const routes = [
    { path: '/', view: 'home' },
    { path: '/items/:id', view: 'details' },
    { path: '/watch/:id', view: 'player' },
  ];
  let eventBus: ReturnType<typeof createEventBus>;

  beforeEach(() => {
    eventBus = createEventBus();
  });

  it('should resolve hosted subpath basePath, params, assets, and hrefs', () => {
    const sut = createClientRouter({
      routes,
      eventBus,
      runtimeGlobal: {
        location: {
          protocol: 'https:',
          pathname: '/previews/pr-77/items/doc-9',
          search: '?tab=episodes',
        },
      },
    });

    const current = sut.resolveCurrent();
    assert.equal(sut.packaged, false);
    assert.equal(sut.basePath, '/previews/pr-77');
    assert.equal(current.path, '/items/doc-9');
    assert.equal(current.params['id'], 'doc-9');
    assert.equal(sut.resolveAsset('/img/a.png'), '/previews/pr-77/img/a.png');
    assert.equal(sut.resolveHref('/watch/doc-9'), '/previews/pr-77/watch/doc-9');
  });

  it('should resolve packaged file:// hash routes, query params, and relative assets', () => {
    const sut = createClientRouter({
      routes,
      eventBus,
      runtimeGlobal: {
        location: {
          protocol: 'file:',
          pathname: '/opt/tv/index.html',
          hash: '#/watch/ep-42?t=10',
          origin: 'null',
          href: 'file:///opt/tv/index.html',
        },
        history: { pushState() {}, replaceState() {} },
        addEventListener() {},
        removeEventListener() {},
      },
    });

    const initial = sut.resolveCurrent();
    assert.equal(sut.packaged, true);
    assert.equal(initial.matched?.['view'], 'player');
    assert.equal(initial.params['id'], 'ep-42');
    assert.equal(initial.query['t'], '10');
    assert.equal(sut.resolveAsset('/img/a.png'), './img/a.png');
    assert.equal(sut.resolveHref('/items/42'), '#/items/42');

    const nav = sut.navigate('/watch/ep-99?t=25', { replace: true });
    assert.equal(nav.params['id'], 'ep-99');
  });

  it('should notify subscribers, emit router:change, and deduplicate repeated pushState calls', () => {
    const changes: unknown[] = [];
    eventBus.on('router:change', (route) => {
      if (route && typeof route === 'object' && 'path' in route) {
        changes.push(route.path);
      }
    });

    const pushed: string[] = [];
    const replaced: string[] = [];
    const sut = createClientRouter({
      routes: [...routes, { path: '/live-tv' }],
      eventBus,
      runtimeGlobal: {
        location: { protocol: 'https:', pathname: '/', search: '', hash: '' },
        history: {
          pushState: (_d: unknown, _t: string, url?: string | URL | null) => { pushed.push(String(url)); },
          replaceState: (_d: unknown, _t: string, url?: string | URL | null) => { replaced.push(String(url)); },
        },
      },
    });

    const observed: string[] = [];
    const unsub = sut.subscribe((r) => observed.push(r.path));
    sut.navigate('/items/123');
    unsub();
    sut.navigate('/watch/123');
    assert.deepEqual(observed, ['/items/123']);
    assert.deepEqual(changes, ['/items/123', '/watch/123']);

    sut.navigate('/live-tv');
    sut.navigate('/live-tv');
    sut.navigate('/live-tv');
    assert.deepEqual(pushed, ['/items/123', '/watch/123', '/live-tv']);
    assert.deepEqual(replaced, ['/live-tv', '/live-tv']);
  });
});

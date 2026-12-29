import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SHARED_ROUTE_METADATA,
  syncRouteHeaderCopy,
  syncRouteViewLayout,
  type RoutePanelElementLike,
} from '../index.ts';

describe('@openwebclient/app-kit/views routeLayoutSync', () => {
  it('defines metadata for all 39 canonical routes', () => {
    const keys = Object.keys(SHARED_ROUTE_METADATA);
    assert.equal(keys.length, 39);
    assert.equal(SHARED_ROUTE_METADATA.player.layoutVariant, 'theater');
    assert.equal(SHARED_ROUTE_METADATA.reader.layoutVariant, 'theater');
    assert.equal(SHARED_ROUTE_METADATA.home.layoutVariant, 'cinema-bleed');
    assert.equal(SHARED_ROUTE_METADATA.servers.layoutVariant, 'utility');
  });

  it('syncs active view attribute, panel visibility, and route header copy', () => {
    const attrs = new Map<string, string>();
    const mainEl = { setAttribute: (k: string, v: string) => { attrs.set(k, v); } };
    const panels: RoutePanelElementLike[] = [
      { dataset: { panel: 'home' }, hidden: false, classList: { toggle: () => true } },
      { dataset: { panel: 'browse' }, hidden: true, classList: { toggle: () => true } },
    ];
    const meta = syncRouteViewLayout(mainEl, 'browse', panels);
    assert.equal(attrs.get('data-active-view'), 'browse');
    assert.equal(panels[0]?.hidden, true);
    assert.equal(panels[1]?.hidden, false);
    assert.equal(meta.id, 'browse');

    const h1 = { textContent: '' };
    const p = { textContent: '' };
    syncRouteHeaderCopy(h1, p, 'browse');
    assert.equal(h1.textContent, 'Browse Full Catalog');
    assert.match(p.textContent, /Filter titles/);
  });
});

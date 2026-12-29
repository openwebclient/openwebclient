import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcSideNav } from '../SbcSideNav.ts';
import { mountComponent } from '#test-harness';

describe('SbcSideNav', () => {
  it('supports collapsible mobile drawer open/close and auto-close on navigation', () => {
    const { el, root, dispatched } = mountComponent(SbcSideNav);
    el.collapsible = true;
    assert.equal(el.collapsible, true);
    assert.equal(el.menuOpen, false);

    root.querySelector('[data-nav-toggle]')?.click();
    assert.equal(el.menuOpen, true);
    assert.equal(dispatched.at(-1)?.type, 'sbc-nav-toggle');
    assert.deepEqual(dispatched.at(-1)?.detail, { open: true });

    root.querySelector('button[data-path="/open-media"]')?.click();
    assert.equal(el.menuOpen, false);
    assert.equal(dispatched.at(-1)?.type, 'sbc-navigate');
    assert.deepEqual(dispatched.at(-1)?.detail, { path: '/open-media' });

    el.openMenu();
    assert.equal(el.menuOpen, true);
    root.querySelector('[data-nav-close]')?.click();
    assert.equal(el.menuOpen, false);
  });

  it('renders monochrome SVG icons, supports top-bar/rail/drawer/bottom-bar layouts, and emits sbc-navigate', () => {
    const { el, root, dispatched } = mountComponent(SbcSideNav, {
      props: {
        layout: 'top-bar',
        items: [
          { path: '/', label: 'Home' },
          { path: '/browse', label: 'Browse' },
          { path: '/source', label: 'Open Media' },
          { path: '/search', label: 'Search' },
          { path: '/watchlist', label: 'Watchlist' },
          { path: '/history', label: 'History' },
        ],
        activePath: '/',
      },
    });
    assert.equal(el.layout, 'top-bar');
    assert.match(root.innerHTML, /<svg /);
    assert.equal(root.innerHTML.includes('🏠'), false);
    assert.match(root.innerHTML, /data-more-toggle="true"/);
    root.querySelector('button[data-path="/history"]')?.click();
    assert.deepEqual(dispatched[0], { type: 'sbc-navigate', detail: { path: '/history' } });

    el.layout = 'rail';
    assert.equal(el.layout, 'rail');
    el.layout = 'drawer';
    assert.equal(el.layout, 'drawer');
    el.layout = 'bottom-bar';
    assert.equal(el.layout, 'bottom-bar');
    assert.ok(root.innerHTML.includes(':host([layout="bottom-bar"])'));
    assert.equal(root.querySelectorAll('button[data-path]').length, 5);
    assert.ok(root.querySelector('[data-nav-toggle="true"]'));
    el.openMenu();
    assert.equal(root.querySelectorAll('button[data-path]').length, 6);
    assert.ok(root.querySelector('button[data-path="/history"]'));
  });
});

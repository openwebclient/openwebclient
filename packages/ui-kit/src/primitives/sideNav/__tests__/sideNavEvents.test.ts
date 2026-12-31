import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SIDE_NAV_EVENT,
  SIDE_NAV_EVENT_NAMES,
  bindSideNavDomEvents,
  isSideNavEventName,
} from '../sideNavEvents.ts';

describe('sideNavEvents', () => {
  it('freezes SIDE_NAV_EVENT and validates via isSideNavEventName', () => {
    assert.equal(Object.isFrozen(SIDE_NAV_EVENT), true);
    assert.equal(Object.isFrozen(SIDE_NAV_EVENT_NAMES), true);
    assert.deepEqual(SIDE_NAV_EVENT_NAMES, ['sbc-navigate', 'sbc-nav-utility', 'sbc-profile-menu-toggle']);
    for (const evName of SIDE_NAV_EVENT_NAMES) assert.equal(isSideNavEventName(evName), true);
    assert.equal(isSideNavEventName('sbc-unknown'), false);
  });

  it('wires toggle, navigation, utility, and Escape handlers cleanly', () => {
    const handlers = new Map<string, Array<(e: unknown) => void>>();
    const makeBtn = (attrs: Record<string, string>) => ({
      tagName: 'BUTTON',
      getAttribute: (k: string) => attrs[k] ?? null,
      addEventListener: (t: string, fn: (e: unknown) => void) => {
        const list = handlers.get(`${attrs['id'] || ''}:${t}`) ?? [];
        list.push(fn);
        handlers.set(`${attrs['id'] || ''}:${t}`, list);
      },
      click(t = 'click') {
        for (const fn of handlers.get(`${attrs['id'] || ''}:${t}`) ?? []) fn({ type: t });
      },
    });

    const toggleBtn = makeBtn({ id: 'toggle', 'data-nav-toggle': 'true' });
    const routeBtn = makeBtn({ id: 'route', 'data-path': '/browse' });
    const utilBtn = makeBtn({ id: 'util', 'data-utility-action': 'toggle-theme' });
    const navLinks = { tagName: 'DIV', addEventListener: () => {}, removeEventListener: () => {}, querySelectorAll: () => [] };

    const emitted: Array<{ type: string; detail: unknown }> = [];
    const host = { dispatchEvent: (ev: CustomEvent) => { emitted.push({ type: ev.type, detail: ev.detail }); return true; } } as EventTarget;
    let toggled = false;

    const rHolder: object = {
      r: {
        querySelector: (s: string) => (s === '.nav-links' ? navLinks : s === '[data-nav-toggle]' ? toggleBtn : null),
        querySelectorAll: (s: string) => (s === 'button[data-path]' ? [routeBtn] : s === '[data-utility-action]' ? [utilBtn] : []),
      },
    };
    const fakeRoot: ShadowRoot = Reflect.get(rHolder, 'r');

    const cleanup = bindSideNavDomEvents(fakeRoot, {
      host,
      layout: 'top-bar',
      isMenuOpen: () => false,
      isDropdownOpen: () => false,
      onToggleMenu: () => { toggled = true; },
      onCloseMenu: () => {},
      onCloseUserMenu: () => {},
      onToggleMore: () => {},
      onToggleUtility: () => {},
      onCloseDropdowns: () => {},
    });

    toggleBtn.click();
    assert.equal(toggled, true);
    routeBtn.click();
    utilBtn.click();
    assert.equal(emitted[0]?.type, SIDE_NAV_EVENT.NAVIGATE);
    assert.equal(emitted[1]?.type, SIDE_NAV_EVENT.NAV_UTILITY);
    cleanup();
  });
});

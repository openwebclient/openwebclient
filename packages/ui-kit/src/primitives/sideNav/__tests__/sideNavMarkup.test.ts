import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_NAV_ITEMS, renderNavButtonHtml, renderSideNavMarkup, renderUtilityAndProfileHtml } from '../sideNavMarkup.ts';
import { renderRouteIconSvg } from '../sideNavIcons.ts';

describe('sideNavMarkup', () => {
  it('renders nav buttons, utility menu, profile initials, and overflow menu', () => {
    assert.equal(DEFAULT_NAV_ITEMS.length, 6);
    assert.ok(DEFAULT_NAV_ITEMS.some((item) => item.path === '/open-media'));
    assert.equal(renderRouteIconSvg('/open-media'), renderRouteIconSvg('/source'));
    const btn = renderNavButtonHtml({ path: '/browse', label: 'Browse' }, '/browse');
    assert.ok(btn.includes('aria-current="page"'));

    const util = renderUtilityAndProfileHtml(
      { enabled: true, themeMode: 'light', inspectorOpen: true },
      { label: 'Dev User', initials: 'du', path: '/profiles' },
      true,
    );
    assert.ok(util.includes('Switch to Dark Theme'));
    assert.ok(util.includes('DU'));

    const html = renderSideNavMarkup({
      styles: ':host{}',
      brand: { logoMark: 'OC', appName: 'OpenClient', tagline: 'Cinema' },
      activePath: '/',
      activeLabel: 'Home',
      primaryItems: DEFAULT_NAV_ITEMS.slice(0, 5),
      overflowItems: DEFAULT_NAV_ITEMS.slice(5),
      menuOpen: false,
      moreOpen: false,
      utilityOpen: false,
      utilityState: null,
      profile: null,
    });
    assert.ok(html.includes('data-more-toggle="true"'));
    assert.ok(html.includes('OpenClient'));
  });
});

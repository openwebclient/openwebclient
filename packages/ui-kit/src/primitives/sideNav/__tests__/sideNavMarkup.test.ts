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

    const customBtn = renderNavButtonHtml(
      { path: '/unknown', label: 'Custom', iconSvg: '<svg data-custom="true"></svg>' },
      '/',
    );
    assert.ok(customBtn.includes('<svg data-custom="true"></svg>'));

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
    assert.ok(html.includes('<slot name="brand">'));
  });

  it('supports brand label, badge, svg, href, and hideBrand overrides', () => {
    const customSvg = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>';
    const custom = renderSideNavMarkup({
      styles: ':host{}',
      brand: { logoMark: 'BA', appName: 'Bradley Awodu', tagline: 'Portfolio', href: '/about', svg: customSvg },
      activePath: '/',
      activeLabel: 'Home',
      primaryItems: DEFAULT_NAV_ITEMS.slice(0, 2),
      overflowItems: [],
      menuOpen: false,
      moreOpen: false,
      utilityOpen: false,
      utilityState: null,
      profile: null,
    });
    assert.ok(custom.includes('Bradley Awodu'));
    assert.ok(custom.includes('href="/about"'));
    assert.ok(custom.includes(customSvg));
    assert.ok(custom.includes('emblem-svg'));

    const hidden = renderSideNavMarkup({
      styles: ':host{}',
      brand: { logoMark: 'OC', appName: 'OpenClient', tagline: 'Cinema', hideBrand: true },
      activePath: '/',
      activeLabel: 'Home',
      primaryItems: DEFAULT_NAV_ITEMS.slice(0, 2),
      overflowItems: [],
      menuOpen: false,
      moreOpen: false,
      utilityOpen: false,
      utilityState: null,
      profile: null,
    });
    assert.ok(!hidden.includes('class="brand-home"'));
    assert.ok(hidden.includes('brand brand-hidden'));
    assert.ok(hidden.includes('data-nav-close="true"'));
  });
});

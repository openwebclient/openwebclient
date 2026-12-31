import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  APP_SHELL_STYLES,
  renderActionPill,
  renderAppShellMarkup,
  renderRouteHeader,
} from '../index.ts';

describe('@openwebclient/ui-chrome/shell', () => {
  it('exports semantic app-shell CSS with skip-link, safe-area container, slots, and devtools dock', () => {
    assert.match(APP_SHELL_STYLES, /\.sbc-skip-link/);
    assert.match(APP_SHELL_STYLES, /\.sbc-shell/);
    assert.match(APP_SHELL_STYLES, /--sbc-safe-area-inset/);
    assert.match(APP_SHELL_STYLES, /\.sbc-persona-slot/);
    assert.match(APP_SHELL_STYLES, /\.sbc-tour-slot\{[^}]*height:0;[^}]*overflow:visible;[^}]*pointer-events:none/);
    assert.match(APP_SHELL_STYLES, /\.sbc-tour-slot > sbc-guided-tour\{position:absolute;[^}]*pointer-events:auto/);
    assert.match(APP_SHELL_STYLES, /\.sbc-main:not\(\[data-active-view="home"\]\) \.sbc-tour-slot/);
    assert.match(APP_SHELL_STYLES, /sbc-guided-tour:not\(:defined\),sbc-persona-lens:not\(:defined\)\{display:none\}/);
    assert.match(APP_SHELL_STYLES, /min-height:65dvh/);
    assert.match(APP_SHELL_STYLES, /data-route-loading="true"/);
    assert.match(APP_SHELL_STYLES, /prefers-reduced-motion:reduce/);
    assert.match(APP_SHELL_STYLES, /\.sbc-devtools-dock/);
    assert.match(APP_SHELL_STYLES, /\.sbc-action-pill,\.filter-pill\{/);
    assert.match(APP_SHELL_STYLES, /\.sbc-action-pill\.active,\.filter-pill\.active\{/);
    assert.match(APP_SHELL_STYLES, /\.sbc-empty-card,\.empty-card\{/);
    assert.match(APP_SHELL_STYLES, /#openclient-view-host:not\(\[data-panel="home"\]\)/);
    assert.match(APP_SHELL_STYLES, /\.capability-strip\{/);
    assert.match(APP_SHELL_STYLES, /\.downloads-slot\[hidden\]\{display:none\}/);
    assert.match(APP_SHELL_STYLES, /\.player-header\{/);
    assert.match(APP_SHELL_STYLES, /\.comics-series-grid\{/);
  });

  it('renders semantic app-shell markup with all required slots and progressive-disclosure dock', () => {
    const html = renderAppShellMarkup({ safeAreaInsetPx: 32, classPrefix: 'bmsse' });
    assert.match(html, /class="bmsse-skip-link" href="#bmsse-main"/);
    assert.match(html, /data-safe-area-inset="32"/);
    assert.match(html, /<sbc-side-nav id="bmsse-nav"/);
    assert.match(html, /<sbc-persona-lens id="bmsse-persona-lens"/);
    assert.match(html, /<sbc-notification-center id="bmsse-notifs"/);
    assert.match(html, /<sbc-guided-tour id="bmsse-guided-tour" aria-label="Interactive Guided Walkthrough" hidden>/);
    assert.match(html, /<sbc-glossary-panel id="bmsse-glossary"/);
    assert.match(html, /<sbc-audio-mini-player id="bmsse-audio-bar"/);
    assert.match(html, /<sbc-layout-inspector id="bmsse-layout-inspector" hide-trigger>/);
    assert.match(html, /<sbc-devtools-overlay id="bmsse-devtools" compact hide-trigger>/);
  });

  it('allows consumer apps to opt out of personaSlot and tourSlot top-chrome overlays', () => {
    const html = renderAppShellMarkup({ classPrefix: 'port', personaSlot: false, tourSlot: false });
    assert.doesNotMatch(html, /port-persona-slot/);
    assert.doesNotMatch(html, /<sbc-persona-lens/);
    assert.doesNotMatch(html, /port-tour-slot/);
    assert.doesNotMatch(html, /<sbc-guided-tour/);
  });

  it('renders escaped unified route header and action pills including single quotes', () => {
    const header = renderRouteHeader({
      title: "Browse 'Catalog' & <More>",
      subtitle: "User's 108 titles",
      actionHtml: renderActionPill({ label: 'Episodes', id: 'btn-episodes', active: true, dataAttrs: { view: 'player' } }),
    });
    assert.match(header, /Browse &#39;Catalog&#39; &amp; &lt;More&gt;/);
    assert.match(header, /User&#39;s 108 titles/);
    assert.match(header, /id="btn-episodes"/);
    assert.match(header, /data-view="player"/);
    assert.match(header, /sbc-action-pill active/);
  });
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEVTOOLS_OVERLAY_STYLES,
  DEVTOOLS_SLIDERS_SVG,
  renderDevToolsLayoutSection,
  renderDevToolsPillGroup,
  syncDevToolsLayoutReadout,
} from '../devToolsStyles.ts';

describe('devToolsStyles', () => {
  it('renders pill groups, layout controls, and handles null shadow readout sync', () => {
    assert.ok(DEVTOOLS_OVERLAY_STYLES.includes(':host([open]){position:relative;z-index:10001}'));
    assert.ok(DEVTOOLS_SLIDERS_SVG.includes('<svg'));

    const pills = renderDevToolsPillGroup('theme', 'Theme', 'midnight', [{ id: 'midnight', label: 'Midnight' }]);
    assert.ok(pills.includes('aria-checked="true"'));
    assert.equal(renderDevToolsPillGroup('theme', 'Theme', undefined, []), '');

    const section = renderDevToolsLayoutSection({
      activeMode: 'desktop-standard',
      navChrome: 'top-bar',
      strictBinding: true,
      isOverridden: false,
      overrideMode: 'auto',
      scale01: 0.6,
      containerWidth: 1280,
      containerHeight: 720,
      modeOptions: [{ id: 'auto', label: 'Auto' }],
    });
    assert.ok(section.includes('Auto layout is locked to live viewport size'));
    assert.equal(syncDevToolsLayoutReadout(null, undefined), false);
  });
});

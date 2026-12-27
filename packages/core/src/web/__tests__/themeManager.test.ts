import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BUILT_IN_THEMES,
  createThemeManager,
} from '#core/web/themeManager';

describe('createThemeManager', () => {
  it('should switch theme presets, clamp backdropOpacity, sanitize customCss, and render :root style blocks', () => {
    assert.ok('--sbc-primary' in BUILT_IN_THEMES.midnight);
    const mgr = createThemeManager({ themeId: 'midnight' });
    assert.equal(mgr.getPreferences().themeId, 'midnight');

    mgr.setTheme('purple-haze');
    assert.equal(mgr.getPreferences().themeId, 'purple-haze');

    mgr.setCustomCss('body { color: red; }</style><script>alert(1)</script>');
    mgr.updatePreferences({ backdropOpacity: 1.5, density: 'compact' });

    const prefs = mgr.getPreferences();
    assert.equal(prefs.backdropOpacity, 1);
    assert.equal(prefs.density, 'compact');
    assert.equal(prefs.customCss.includes('</style'), false);

    const css = mgr.renderThemeStyleBlock();
    assert.ok(css.includes(':root {'));
    assert.ok(css.includes('--sbc-primary: #9333ea;'));
    assert.ok(css.includes('--sbc-backdrop-opacity: 1;'));
  });
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { HERO_ICONS, HERO_STYLES } from '../heroStyles.ts';

describe('discovery/helpers/heroStyles', () => {
  it('exports billboard CSS and monochrome hero SVG icons', () => {
    assert.ok(HERO_STYLES.includes('.hero-scrim-h'));
    assert.ok(HERO_STYLES.includes('full-bleed'));
    for (const svg of Object.values(HERO_ICONS)) {
      assert.ok(svg.includes('<svg'));
      assert.ok(svg.includes('aria-hidden="true"'));
    }
  });
});

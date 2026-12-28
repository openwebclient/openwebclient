import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { OBSIDIAN_SKY_THEME, SOLAR_ANIME_THEME } from '../extraPresets.ts';

describe('theme/extraPresets', () => {
  it('defines immutable Solar Anime and Obsidian Sky theme presets', () => {
    assert.equal(SOLAR_ANIME_THEME.id, 'solar-anime');
    assert.equal(SOLAR_ANIME_THEME.palette.primary, '#ff6b00');
    assert.equal(OBSIDIAN_SKY_THEME.id, 'obsidian-sky');
    assert.equal(OBSIDIAN_SKY_THEME.palette.primary, '#38bdf8');
  });
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_THEME_ID, MIDNIGHT_CINEMA_THEME, THEME_PRESETS } from '../presets.ts';

describe('theme/presets', () => {
  it('defaults to Midnight Cinema and exposes all 4 built-in presets', () => {
    assert.equal(DEFAULT_THEME_ID, 'midnight-cinema');
    assert.equal(MIDNIGHT_CINEMA_THEME.palette.canvas, '#0b0c10');
    assert.equal(MIDNIGHT_CINEMA_THEME.palette.primary, '#e50914');
    assert.deepEqual(Object.keys(THEME_PRESETS), ['midnight-cinema', 'solar-anime', 'golden-wind', 'obsidian-sky']);
  });
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { THEME_CATALOG, loadThemePreset } from '@openwebclient/ui-tokens/catalog';
import { applyTheme, resetThemeManager } from '@openwebclient/ui-tokens/theme';

const parseHex = (hex: string): readonly [number, number, number] => {
  const clean = hex.trim().replace(/^#/, '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = Number.parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const channelLuminance = (c: number): number => {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
};

const relativeLuminance = (hex: string): number => {
  const [r, g, b] = parseHex(hex);
  return 0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b);
};

const contrastRatio = (fgHex: string, bgHex: string): number => {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
};

describe('12+ WCAG AA theme preset catalog', () => {
  it('exposes >= 12 paired dark and light presets across all 5 styling variants', () => {
    assert.ok(THEME_CATALOG.length >= 12);
    const variants = new Set(THEME_CATALOG.map((e) => e.variant));
    assert.deepEqual([...variants].sort(), ['broadcast', 'cinema', 'editorial', 'high-contrast', 'reading']);

    const ids = new Set(THEME_CATALOG.map((e) => e.id));
    for (const entry of THEME_CATALOG) {
      assert.ok(ids.has(entry.pairedId), `Missing pairedId ${entry.pairedId}`);
      assert.equal(entry.swatches.length, 3);
    }
  });

  it('lazily loads every preset and verifies WCAG AA (>= 4.5:1) contrast pairs', async () => {
    for (const entry of THEME_CATALOG) {
      const theme = await loadThemePreset(entry.id);
      assert.equal(theme.id, entry.id);
      assert.equal(theme.polarity, entry.polarity);
      assert.equal(theme.variant, entry.variant);

      const textOnCanvas = contrastRatio(theme.palette.text, theme.palette.canvas);
      const textOnSurface = contrastRatio(theme.palette.text, theme.palette.surface);
      const secondaryOnSurface = contrastRatio(theme.palette.textSecondary, theme.palette.surface);
      const onPrimaryRatio = contrastRatio(theme.palette.onPrimary, theme.palette.primary);

      assert.ok(textOnCanvas >= 4.5, `${entry.id} text/canvas ${textOnCanvas.toFixed(2)} < 4.5`);
      assert.ok(textOnSurface >= 4.5, `${entry.id} text/surface ${textOnSurface.toFixed(2)} < 4.5`);
      assert.ok(secondaryOnSurface >= 4.5, `${entry.id} textSecondary/surface ${secondaryOnSurface.toFixed(2)} < 4.5`);
      assert.ok(onPrimaryRatio >= 4.5, `${entry.id} onPrimary/primary ${onPrimaryRatio.toFixed(2)} < 4.5`);
    }
  });

  it('applies light preset palette directly with data-theme=light', async () => {
    resetThemeManager();
    const sepia = await loadThemePreset('warm-sepia');
    const attrs = new Map<string, string>();
    const props = new Map<string, string>();
    const applied = applyTheme(sepia, undefined, {
      style: { setProperty: (k, v) => props.set(k, v), removeProperty: (k) => props.delete(k) },
      getAttribute: (k) => attrs.get(k) ?? null,
      setAttribute: (k, v) => { attrs.set(k, v); },
    });

    assert.equal(applied.id, 'warm-sepia');
    assert.equal(attrs.get('data-theme'), 'light');
    assert.equal(props.get('--sbc-canvas'), '#f5efe6');
  });
});

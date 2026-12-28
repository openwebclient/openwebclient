import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { LIGHT_THEME_CSS_VARIABLES, MIDNIGHT_CINEMA_THEME, themeToCssVariables } from '../theme/index.ts';
import { renderDesignTokenCssBlock, SBC_DESIGN_TOKENS, SBC_INTERACTIVE_CSS } from '../tokens.ts';

describe('Design tokens & theme token guard', () => {
  it('exposes canonical --sbc-* design tokens and interactive CSS foundation', () => {
    assert.ok(SBC_DESIGN_TOKENS.surface.includes('--sbc-surface'));
    assert.ok(SBC_DESIGN_TOKENS.primary.includes('--sbc-primary'));
    assert.ok(SBC_INTERACTIVE_CSS.includes('prefers-reduced-motion:reduce'));
    assert.ok(renderDesignTokenCssBlock().includes('--sbc-primary'));
  });

  it('defines dark + light semantic tint/border/track tokens and forbids bare rgba(255,255,255,...) in UI packages', () => {
    const darkVars = themeToCssVariables(MIDNIGHT_CINEMA_THEME);
    for (const token of ['--sbc-tint-subtle', '--sbc-tint-hover', '--sbc-border-hover', '--sbc-track-bg', '--sbc-scrollbar-thumb']) {
      assert.ok(darkVars[token], `Dark theme must define ${token}`);
      assert.ok(LIGHT_THEME_CSS_VARIABLES[token], `Light theme must define ${token}`);
    }

    const packagesDir = path.resolve(import.meta.dirname, '..', '..', '..');
    const uiDirs = ['ui-kit', 'ui-chrome', 'ui-player', 'ui-catalog', 'ui-admin', 'ui-live', 'ui-books', 'ui-music'];
    const offenders: string[] = [];

    const walk = (dir: string): void => {
      if (!fs.existsSync(dir)) return;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (!['node_modules', 'dist', '__tests__', 'coverage'].includes(entry.name)) walk(full);
          continue;
        }
        if (!entry.name.endsWith('.ts')) continue;
        const rel = path.relative(packagesDir, full).replace(/\\/g, '/');
        if (rel.startsWith('ui-kit/src/theme/') || rel === 'ui-kit/src/tokens.ts') continue;

        const text = fs.readFileSync(full, 'utf8');
        const regex = /rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*[\d.]+\s*\)/g;
        let match: RegExpExecArray | null;
        while ((match = regex.exec(text)) !== null) {
          const before = text.slice(Math.max(0, match.index - 55), match.index);
          const isTokenFallback = /var\(--sbc-[^)]*,\s*$/.test(before) || /var\(--sbc-[^)]*,\s*inset 0 1px 0\s*$/.test(before);
          if (!isTokenFallback) offenders.push(`${rel}:${match.index}`);
        }
      }
    };

    for (const d of uiDirs) walk(path.join(packagesDir, d, 'src'));
    assert.deepEqual(offenders, [], `Found bare un-tokenized rgba(255,255,255,...) literals: ${offenders.join(', ')}`);
  });
});

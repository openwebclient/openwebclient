import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import * as barrel from '../index.ts';
import { LIGHT_THEME_CSS_VARIABLES, MIDNIGHT_CINEMA_THEME, themeToCssVariables } from '../theme/index.ts';
import { renderDesignTokenCssBlock, SBC_DESIGN_TOKENS, SBC_INTERACTIVE_CSS } from '../tokens.ts';

describe('ui-tokens Wave-0 design tokens & zero-dependency contract', () => {
  it('exposes canonical --sbc-* design tokens, interactive CSS, and :host token block', () => {
    assert.ok(SBC_DESIGN_TOKENS.surface.includes('--sbc-surface'));
    assert.ok(SBC_DESIGN_TOKENS.primary.includes('--sbc-primary'));
    assert.ok(SBC_INTERACTIVE_CSS.includes('prefers-reduced-motion:reduce'));

    const block = renderDesignTokenCssBlock();
    assert.ok(block.startsWith(':host {'));
    assert.ok(block.includes('--sbc-primary: #e50914;'));
    assert.ok(block.endsWith('}'));
  });

  it('re-exports all public symbols from the root barrel and defines dark + light semantic tokens', () => {
    assert.equal(barrel.SBC_DESIGN_TOKENS, SBC_DESIGN_TOKENS);
    assert.ok(barrel.SBC_Z_INDEX.MODAL > 0);
    assert.ok(barrel.SBC_Z_INDEX.MODAL_BACKDROP > barrel.SBC_Z_INDEX.DEVTOOLS_DOCK);
    assert.ok(barrel.SBC_Z_INDEX.MODAL_PANEL > barrel.SBC_Z_INDEX.MODAL_BACKDROP);
    assert.ok(barrel.SBC_Z_INDEX.MODAL_BACKDROP > barrel.SBC_Z_INDEX.NAV_BAR);
    assert.equal(typeof barrel.adoptSharedStyles, 'function');
    assert.equal(typeof barrel.applyTheme, 'function');
    assert.equal(typeof barrel.applyDisplayTheme, 'function');
    assert.equal(typeof barrel.applyDeviceTargetPresentation, 'function');
    assert.ok(barrel.SBC_SHARED_PRIMITIVE_CSS.includes('.sbc-panel'));

    const darkVars = themeToCssVariables(MIDNIGHT_CINEMA_THEME);
    for (const token of ['--sbc-tint-subtle', '--sbc-tint-hover', '--sbc-border-hover', '--sbc-track-bg', '--sbc-scrollbar-thumb']) {
      assert.ok(darkVars[token], `Dark theme must define ${token}`);
      assert.ok(LIGHT_THEME_CSS_VARIABLES[token], `Light theme must define ${token}`);
    }
  });

  it('maintains zero @openwebclient/* runtime dependencies in package.json and zero @openwebclient/* source imports', () => {
    const pkgRoot = path.resolve(import.meta.dirname, '..', '..');
    const pkgJsonText = fs.readFileSync(path.join(pkgRoot, 'package.json'), 'utf8');
    const pkgJson: unknown = JSON.parse(pkgJsonText);
    assert.ok(typeof pkgJson === 'object' && pkgJson !== null);

    const deps = Reflect.get(pkgJson, 'dependencies');
    assert.deepEqual(deps, { '@build-once-spa/app-boot': '^0.4.0' });
    assert.equal(Reflect.get(pkgJson, 'sideEffects'), false);

    const srcRoot = path.join(pkgRoot, 'src');
    const workspaceImports: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name !== '__tests__') walk(full);
          continue;
        }
        if (!entry.name.endsWith('.ts')) continue;
        const content = fs.readFileSync(full, 'utf8');
        if (/(?:from|import)\s+['"]@openwebclient\//.test(content)) {
          workspaceImports.push(path.relative(srcRoot, full));
        }
      }
    };
    walk(srcRoot);
    assert.deepEqual(workspaceImports, []);
  });
});

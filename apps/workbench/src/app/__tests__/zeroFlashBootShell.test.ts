import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { transformAppShellHtml } from '@build-once-spa/runtime-base-path';

const WORKBENCH_HTML = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  '..',
  'index.html',
);

/** Verifies zero-flash boot, `:not(:defined)` FOUC containment, and modulepreload on built workbench HTML. */
export function assertZeroFlashBootHtml(html: string): void {
  assert.ok(
    !/>\s*(?:Loading|Booting)[^<]{0,60}<\/div>/i.test(html),
    'Workbench HTML must not render raw 0ms "Loading..." text in a boot container',
  );
  assert.ok(
    /:not\(:defined\)[\s\S]*visibility:\s*hidden/i.test(html),
    'Expected :not(:defined) visibility: hidden FOUC containment for custom elements',
  );
  assert.ok(
    /\[data-boot-shell\][\s\S]*opacity:\s*0[\s\S]*animation:\s*buildOnceBootReveal[\s\S]*animation-delay:\s*(?:1[5-9]\d|[2-9]\d{2})ms/i.test(
      html,
    ),
    'Expected [data-boot-shell] delayed reveal >= 150ms',
  );
  assert.ok(
    /@media\s*\(prefers-reduced-motion:\s*reduce\)/i.test(html),
    'Expected @media (prefers-reduced-motion: reduce) guard',
  );
  assert.ok(
    /window\.__BUILD_ONCE_RESOLVE_ASSET__\(['"]assets\/workbench-app\.[a-f0-9]+\.js['"]\)[\s\S]*preload\.rel\s*=\s*['"]modulepreload['"]/i.test(
      html,
    ),
    'Expected runtime base-path-resolved modulepreload for hashed workbench-app bundle',
  );
  assert.ok(
    !/<link\b[^>]*rel\s*=\s*['"]modulepreload['"][^>]*href\s*=\s*['"]assets\//i.test(html),
    'Must not emit static relative <link rel="modulepreload" href="assets/..."> that 404s on nested deep links',
  );
}

describe('Workbench Zero-Flash Boot & FOUC Regression (#421, #427)', () => {
  it('strips duplicated hand-written boot-shell CSS from source apps/workbench/index.html', async () => {
    const rawHtml = await fs.readFile(WORKBENCH_HTML, 'utf8');
    assert.ok(!rawHtml.includes('.workbench-boot-shell'), 'Source index.html should not duplicate .workbench-boot-shell CSS');
    assert.ok(!rawHtml.includes('workbenchBootReveal'), 'Source index.html should not duplicate workbenchBootReveal keyframes');
    assert.ok(!/>\s*(?:Loading|Booting)[^<]{0,60}<\/div>/i.test(rawHtml));

    const builtHtml = transformAppShellHtml(rawHtml.replace('assets/workbench-app.js', 'assets/workbench-app.deadbeef.js'), {
      mode: 'delayed',
      rootSelector: '#workbench-boot-shell',
      label: 'OpenClient Workbench',
      delayMs: 180,
      accentColor: '#e50914',
      styleId: 'workbench-app-shell-css',
    });
    assertZeroFlashBootHtml(builtHtml);
  });

  it('rejects un-contained main-style workbench HTML lacking :not(:defined) or modulepreload', () => {
    assert.throws(
      () => assertZeroFlashBootHtml('<html><head><style>body{}</style></head><body><div id="app">Loading...</div></body></html>'),
      /Loading|FOUC|modulepreload/,
    );
  });
});

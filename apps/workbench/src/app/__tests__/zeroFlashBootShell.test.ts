import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const WORKBENCH_HTML = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  '..',
  'index.html',
);

/** Verifies zero-flash boot, `:not(:defined)` FOUC containment, and modulepreload on workbench HTML. */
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
    /\.workbench-boot-shell[\s\S]*opacity:\s*0[\s\S]*animation:\s*workbenchBootReveal\s+[^;]*\b(?:1[5-9]\d|[2-9]\d{2})ms\b/i.test(
      html,
    ),
    'Expected .workbench-boot-shell delayed reveal >= 150ms',
  );
  assert.ok(
    /@media\s*\(prefers-reduced-motion:\s*reduce\)/i.test(html),
    'Expected @media (prefers-reduced-motion: reduce) guard',
  );
  assert.ok(
    /rel\s*=\s*['"]modulepreload['"]/.test(html),
    'Expected modulepreload for workbench-app.js entry bundle',
  );
}

describe('Workbench Zero-Flash Boot & FOUC Regression (#421)', () => {
  it('passes zero-flash, FOUC containment, and modulepreload checks on apps/workbench/index.html', async () => {
    const html = await fs.readFile(WORKBENCH_HTML, 'utf8');
    assertZeroFlashBootHtml(html);
  });

  it('rejects un-contained main-style workbench HTML lacking :not(:defined) or modulepreload', () => {
    assert.throws(
      () => assertZeroFlashBootHtml('<html><head><style>body{}</style></head><body><div id="app">Loading...</div></body></html>'),
      /Loading|FOUC|modulepreload/,
    );
  });
});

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

const BUILD_SCRIPT_URL = new URL('../../../../../scripts/build-workbench.mjs', import.meta.url).href;

describe('Workbench Hero Non-Occlusion (#327)', () => {
  it('places guided tour and role perspective panels below #openclient-view-host in footer', async () => {
    const mod: unknown = await import(BUILD_SCRIPT_URL);
    assert.ok(
      typeof mod === 'object' && mod !== null && 'buildWorkbenchHtml' in mod && typeof mod.buildWorkbenchHtml === 'function',
      'Expected buildWorkbenchHtml export from scripts/build-workbench.mjs',
    );
    const rawHtml = await fs.readFile(WORKBENCH_HTML, 'utf8');
    const builtHtml: unknown = mod.buildWorkbenchHtml(rawHtml, 'assets/workbench-app.deadbeef.js');
    assert.equal(typeof builtHtml, 'string');
    if (typeof builtHtml !== 'string') return;

    assert.doesNotMatch(builtHtml, /class="sbc-persona-slot"/);
    assert.doesNotMatch(builtHtml, /class="sbc-tour-slot"/);

    const viewHostIdx = builtHtml.indexOf('<section id="openclient-view-host"></section>');
    const tourIdx = builtHtml.indexOf('<sbc-guided-tour id="guided-tour-bar"');
    const roleIdx = builtHtml.indexOf('<sbc-persona-lens id="role-perspective-panel"');
    const footerIdx = builtHtml.indexOf('<footer class="sbc-surface-bottom">');

    assert.ok(viewHostIdx > 0, 'Expected #openclient-view-host in built workbench HTML');
    assert.ok(footerIdx > viewHostIdx, 'Expected footer after #openclient-view-host');
    assert.ok(tourIdx > footerIdx, 'Expected guided tour below the fold inside footer');
    assert.ok(roleIdx > footerIdx, 'Expected role perspective panel below the fold inside footer');
  });
});

import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { buildWorkbenchHtml } from '../build-workbench.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const WORKBENCH_HTML = path.join(REPO_ROOT, 'apps', 'workbench', 'index.html');

describe('build-workbench (#427)', () => {
  it('injects delayed app-shell CSS, zero-flash boot markup, bootstrap script, and modulepreload', async () => {
    const rawHtml = await fs.readFile(WORKBENCH_HTML, 'utf8');
    const hashedRel = 'assets/workbench-app.1a2b3c4d.js';
    const output = buildWorkbenchHtml(rawHtml, hashedRel);

    assert.ok(output.includes('<style id="workbench-app-shell-css">'));
    assert.ok(output.includes(':not(:defined) { visibility: hidden; }'));
    assert.ok(output.includes('animation-delay: 180ms;'));
    assert.ok(output.includes('id="workbench-boot-shell"'));
    assert.ok(output.includes('data-boot-shell'));
    assert.ok(output.includes('--boot-shell-accent:#e50914;'));
    assert.ok(output.includes('>OpenClient Workbench</span>'));
    assert.ok(output.includes('<sbc-app-version id="workbench-app-version"></sbc-app-version>'));
    assert.ok(output.includes("preload.rel = 'modulepreload'"));
    assert.ok(!output.includes('<link rel="modulepreload" href="assets/'));
    assert.ok(output.includes(`window.__BUILD_ONCE_RESOLVE_ASSET__('${hashedRel}')`));
    assert.ok(output.includes('__BUILD_ONCE_BASE_PATH__'));

    assert.ok(!output.includes('<!-- __BUILD_ONCE_BOOTSTRAP__ -->'));
    assert.ok(!output.includes('.workbench-boot-shell'));
    assert.ok(!output.includes('workbenchBootReveal'));
    assert.ok(!/>\s*(?:Loading|Booting)[^<]{0,60}<\/div>/i.test(output));
  });
});

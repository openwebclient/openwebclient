import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';
import { findSystemChromeExecutable } from '@build-once-spa/deploy-cli';
import { connectCdp, getFreePort, isRecord, sleep, type CdpClient } from '../scripts/cdpClient.ts';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const buildFixtureBundle = async (tmpDir: string): Promise<string> => {
  const entryPath = path.join(tmpDir, 'entry.mjs');
  await fs.writeFile(entryPath, [
    `import { SbcAccountMenu, SbcStepFlowModal } from ${JSON.stringify(path.join(REPO_ROOT, 'packages/ui-account/dist/index.js'))};`,
    `customElements.define('sbc-account-menu', SbcAccountMenu);`,
    `customElements.define('sbc-step-flow-modal', SbcStepFlowModal);`,
    `const menu = document.querySelector('sbc-account-menu');`,
    `const modal = document.querySelector('sbc-step-flow-modal');`,
    `const trigger = document.getElementById('menu-trigger');`,
    `const cta = document.getElementById('underlying-cta');`,
    `window.__clicks = 0;`,
    `cta.addEventListener('click', () => { window.__clicks += 1; });`,
    `menu.contract = { sessionKind: 'guest', identity: { displayName: 'Guest', initials: 'G' }, primaryAction: { kind: 'manage-connection', label: 'Connect Server' }, links: [] };`,
    `const plugin = { id: 'p', title: 'P', steps: [`,
    `  { id: 's1', title: 'Step 1', primaryActionLabel: 'Next', fields: [], validateAndAdvance: () => ({ ok: true }) },`,
    `  { id: 's2', title: 'Step 2', primaryActionLabel: 'Done', fields: [], validateAndAdvance: () => ({ ok: true }) }`,
    `] };`,
    `window.__openModal = () => { modal.openFlow(plugin); };`,
    `trigger.addEventListener('click', (e) => { e.stopPropagation(); menu.open = true; });`,
    `menu.addEventListener('sbc-account-action', () => { modal.openFlow(plugin); });`,
    `window.__ready = true;`,
  ].join('\n'));
  const bundle = await rolldown({ input: entryPath });
  const { output } = await bundle.generate({ format: 'esm' });
  await bundle.close();
  return output[0].code;
};

const evalVal = async (cdp: CdpClient, expression: string): Promise<unknown> => {
  const res = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  return isRecord(res['result']) ? res['result']['value'] : undefined;
};

const readPoint = async (cdp: CdpClient, expression: string): Promise<{ x: number; y: number }> => {
  const val = await evalVal(cdp, expression);
  assert.ok(isRecord(val) && typeof val['x'] === 'number' && typeof val['y'] === 'number');
  return { x: val['x'], y: val['y'] };
};

const clickPoint = async (cdp: CdpClient, x: number, y: number): Promise<void> => {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(60);
};
const pressEscape = async (cdp: CdpClient): Promise<void> => {
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(60);
};
const shadowRectCenter = (hostSel: string, innerSel: string): string =>
  `(() => { const r = document.querySelector(${JSON.stringify(hostSel)}).shadowRoot.querySelector(${JSON.stringify(innerSel)}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`;

describe('Headless Chromium E2E: modal focus & click-trap guard', () => {
  it('restores hit-testing, real clicks, focus, and history across x, backdrop, Escape, and Back', async () => {
    const chromeBin = findSystemChromeExecutable();
    assert.ok(chromeBin, 'System Chromium/Chrome executable is required');
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'owc-modal-e2e-'));
    const jsCode = await buildFixtureBundle(tmpDir);
    const html = `<!doctype html><html><body style="margin:0"><nav style="position:fixed;inset:0 0 auto 0;height:48px;z-index:40"></nav><div style="position:fixed;inset:auto 0 0 0;height:40px;z-index:60"></div><button id="menu-trigger" style="position:fixed;top:10px;right:20px;z-index:45">Menu</button><button id="underlying-cta" style="position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:180px;height:48px">Page Action</button><sbc-account-menu></sbc-account-menu><sbc-step-flow-modal></sbc-step-flow-modal><script type="module" src="/app.js"></script></body></html>`;
    const server = http.createServer((req, res) => {
      if (req.url === '/app.js') { res.writeHead(200, { 'content-type': 'application/javascript' }); res.end(jsCode); return; }
      res.writeHead(200, { 'content-type': 'text/html' }); res.end(html);
    });
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
    const addr = server.address();
    assert.ok(isRecord(addr) && typeof addr['port'] === 'number');
    const port = addr['port'];
    const cdpPort = await getFreePort();
    const chrome = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu', '--window-size=1280,800', `--user-data-dir=${path.join(tmpDir, 'chrome-profile')}`, `--remote-debugging-port=${cdpPort}`, 'about:blank'], { stdio: 'ignore' });
    let cdp: CdpClient | null = null;
    try {
      cdp = await connectCdp(cdpPort);
      await cdp.send('Page.enable');
      await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/` });
      for (let i = 0; i < 40 && !(await evalVal(cdp, 'Boolean(window.__ready)')); i += 1) await sleep(50);

      const assertUnderlyingClickable = async (client: CdpClient, expectedClicks: number): Promise<void> => {
        const pt = await readPoint(client, '(() => { const r = document.getElementById("underlying-cta").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()');
        const hitId = await evalVal(client, `document.elementFromPoint(${pt.x}, ${pt.y})?.id`);
        assert.equal(hitId, 'underlying-cta');
        await clickPoint(client, pt.x, pt.y);
        assert.equal(await evalVal(client, 'window.__clicks'), expectedClicks);
      };

      await assertUnderlyingClickable(cdp, 1);
      await evalVal(cdp, 'document.getElementById("menu-trigger").click()');
      await sleep(40);
      assert.equal(Number(await evalVal(cdp, 'getComputedStyle(document.querySelector("sbc-account-menu")).zIndex')) > 60, true);
      await pressEscape(cdp);
      assert.equal(await evalVal(cdp, 'document.querySelector("sbc-account-menu").open'), false);
      assert.equal(await evalVal(cdp, 'Boolean(document.querySelector("sbc-account-menu").shadowRoot.querySelector(".menu"))'), false);
      await assertUnderlyingClickable(cdp, 2);

      await evalVal(cdp, 'document.getElementById("menu-trigger").click()');
      await sleep(40);
      const ctaPt = await readPoint(cdp, shadowRectCenter('sbc-account-menu', '.primary-cta'));
      await clickPoint(cdp, ctaPt.x, ctaPt.y);
      assert.equal(Number(await evalVal(cdp, 'getComputedStyle(document.querySelector("sbc-step-flow-modal")).zIndex')) > 60, true);
      const closePt = await readPoint(cdp, shadowRectCenter('sbc-step-flow-modal', '[data-flow-close]'));
      await clickPoint(cdp, closePt.x, closePt.y);
      assert.equal(await evalVal(cdp, 'document.querySelector("sbc-step-flow-modal").open'), false);
      assert.equal(await evalVal(cdp, 'Boolean(document.querySelector("sbc-step-flow-modal").shadowRoot.querySelector(".backdrop"))'), false);
      assert.equal(await evalVal(cdp, 'Boolean(window.history.state?.__sbcStepFlow)'), false);
      assert.notEqual(await evalVal(cdp, 'document.activeElement?.tagName'), 'SBC-ACCOUNT-MENU');
      await assertUnderlyingClickable(cdp, 3);

      await evalVal(cdp, 'window.__openModal()');
      await sleep(40);
      await clickPoint(cdp, 20, 20);
      assert.equal(await evalVal(cdp, 'document.querySelector("sbc-step-flow-modal").open'), false);
      assert.equal(await evalVal(cdp, 'Boolean(window.history.state?.__sbcStepFlow)'), false);
      await assertUnderlyingClickable(cdp, 4);

      await evalVal(cdp, 'window.__openModal()');
      await sleep(40);
      await pressEscape(cdp);
      assert.equal(await evalVal(cdp, 'document.querySelector("sbc-step-flow-modal").open'), false);
      assert.equal(await evalVal(cdp, 'Boolean(window.history.state?.__sbcStepFlow)'), false);
      await assertUnderlyingClickable(cdp, 5);

      await evalVal(cdp, 'window.__openModal()');
      await sleep(40);
      const nextPt = await readPoint(cdp, shadowRectCenter('sbc-step-flow-modal', 'button[type=submit]'));
      await clickPoint(cdp, nextPt.x, nextPt.y);
      assert.equal(await evalVal(cdp, 'document.querySelector("sbc-step-flow-modal").shadowRoot.textContent.includes("Step 2")'), true);
      const backPt = await readPoint(cdp, shadowRectCenter('sbc-step-flow-modal', '[data-flow-back]'));
      await clickPoint(cdp, backPt.x, backPt.y);
      assert.equal(await evalVal(cdp, 'document.querySelector("sbc-step-flow-modal").shadowRoot.textContent.includes("Step 1")'), true);
      await clickPoint(cdp, backPt.x, backPt.y);
      assert.equal(await evalVal(cdp, 'document.querySelector("sbc-step-flow-modal").open'), false);
      assert.equal(await evalVal(cdp, 'Boolean(window.history.state?.__sbcStepFlow)'), false);
      await assertUnderlyingClickable(cdp, 6);
    } finally {
      cdp?.close();
      chrome.kill('SIGKILL');
      server.close();
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { connectCdp, getFreePort, isRecord, sleep } from './cdpClient.ts';
import { resolveChromeCandidates } from './config/defaults.ts';
import { runContainmentAudit, type ViewportContainmentReport } from './containmentAudit.ts';
import { runWorkbenchFourTierGate, type WorkbenchUiGateOutput } from './fourTierUiGate.ts';

/** DOM hydration, box-containment, and 4-tier UI gate snapshot collected from the live workbench via CDP. */
export interface LiveDomSnapshot {
  readonly title: string;
  readonly hasSideNav: boolean;
  readonly navHtml: number;
  readonly mainLen: number;
  readonly containment?: ReadonlyArray<ViewportContainmentReport>;
  readonly uiGate?: WorkbenchUiGateOutput;
}

const CHROME_CANDIDATES = resolveChromeCandidates();

const DOM_HYDRATION_EXPR = `(() => {
  const nav = document.querySelector('sbc-side-nav');
  const navHtml = nav && nav.shadowRoot ? nav.shadowRoot.innerHTML.length : 0;
  const mainLen = (document.querySelector('main')?.innerText || '').trim().length;
  return { title: document.title, hasSideNav: Boolean(nav), navHtml, mainLen };
})()`;

const asLiveDomSnapshot = (val: unknown): LiveDomSnapshot | null => {
  if (!isRecord(val)) return null;
  if (typeof val['hasSideNav'] !== 'boolean' || typeof val['navHtml'] !== 'number' || typeof val['mainLen'] !== 'number') {
    return null;
  }
  return {
    title: typeof val['title'] === 'string' ? val['title'] : '',
    hasSideNav: val['hasSideNav'],
    navHtml: val['navHtml'],
    mainLen: val['mainLen'],
  };
};

/** Launches headless Chromium over CDP and audits DOM hydration + viewport box containment. */
export const runLiveBrowserCheck = async (
  baseUrl: string,
  candidates: ReadonlyArray<string> = CHROME_CANDIDATES,
): Promise<LiveDomSnapshot> => {
  const chromeBin = candidates.find((bin) => fs.existsSync(bin));
  if (!chromeBin) throw new Error('Headless Chromium/Chrome binary not found.');

  const port = await getFreePort();
  const userDataDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'owc-live-cdp-'));
  const chrome = spawn(chromeBin, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    `--remote-debugging-port=${port}`, `--user-data-dir=${userDataDir}`, 'about:blank',
  ], { stdio: 'ignore' });

  const consoleErrors: string[] = [];
  const exceptions: string[] = [];
  const httpFailures: Array<{ url: string; status: number }> = [];

  try {
    const cdp = await connectCdp(port);
    await Promise.all([cdp.send('Page.enable'), cdp.send('Runtime.enable'), cdp.send('Log.enable'), cdp.send('Network.enable')]);

    cdp.on('Runtime.consoleAPICalled', (p) => { if (p['type'] === 'error') consoleErrors.push(JSON.stringify(p['args'] ?? [])); });
    cdp.on('Log.entryAdded', (p) => {
      const entry = isRecord(p['entry']) ? p['entry'] : null;
      if (entry?.['level'] === 'error') consoleErrors.push(typeof entry['text'] === 'string' ? entry['text'] : 'Log error');
    });

    cdp.on('Runtime.exceptionThrown', (p) => { exceptions.push(JSON.stringify(p['exceptionDetails'] ?? 'Uncaught exception')); });
    cdp.on('Network.responseReceived', (p) => {
      const res = isRecord(p['response']) ? p['response'] : null;
      if (res && typeof res['status'] === 'number' && res['status'] >= 400) {
        httpFailures.push({ url: typeof res['url'] === 'string' ? res['url'] : '', status: res['status'] });
      }
    });

    await cdp.send('Page.navigate', { url: `${baseUrl}/` });
    let dom: LiveDomSnapshot | null = null;
    for (let i = 0; i < 40; i += 1) {
      const evalRes = await cdp.send('Runtime.evaluate', { returnByValue: true, expression: DOM_HYDRATION_EXPR });
      const resRec = isRecord(evalRes['result']) ? evalRes['result'] : null;
      dom = asLiveDomSnapshot(resRec?.['value']);
      if (dom?.hasSideNav && dom.navHtml > 100 && dom.mainLen > 0) break;
      await sleep(250);
    }

    await sleep(750);
    if (!dom?.hasSideNav || dom.navHtml <= 100 || dom.mainLen <= 0) {
      cdp.close();
      throw new Error(`Workbench DOM failed to hydrate: ${JSON.stringify(dom)}`);
    }

    const containment = await runContainmentAudit(cdp);
    const uiGate = await runWorkbenchFourTierGate(cdp, baseUrl);
    cdp.close();

    const boxFailures = containment.flatMap((r) => r.violations.map((v) => ({ viewport: r.viewport, ...v })));
    if (consoleErrors.length > 0 || exceptions.length > 0 || httpFailures.length > 0 || boxFailures.length > 0 || !uiGate.report.ok) {
      throw new Error(JSON.stringify({ consoleErrors, exceptions, httpFailures, boxFailures, uiGate: uiGate.report }, null, 2));
    }

    return { ...dom, containment, uiGate };
  } finally {
    chrome.kill('SIGKILL');
    await fsp.rm(userDataDir, { recursive: true, force: true }).catch(() => undefined);
  }
};

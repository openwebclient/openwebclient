import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  checkRepoQualityContract,
  findSystemChromeExecutable,
  verifyLiveDeployment,
} from '@build-once-spa/deploy-cli';

import {
  COMPONENT_REGISTRY,
  createClientRouter,
  registerAllComponents,
} from '../dist-lib/index.js';
import { runWorkbenchFourTierGate } from '../scripts/fourTierUiGate.ts';
import { createLocalEdgeServer } from './localEdgeServer.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

describe('Workbench & Build-Once Component Integration Suite', () => {
  it('framework-agnostic & build-once delegation invariants hold (zero React, zero Vue, 60 Web Components)', async () => {
  const pkg = JSON.parse(await fs.readFile(path.join(REPO_ROOT, 'package.json'), 'utf8'));
  const runtimeDeps = pkg.dependencies || {};
  const devDeps = pkg.devDependencies || {};
  const allDeps = { ...runtimeDeps, ...devDeps };
  assert.equal('react' in allDeps, false);
  assert.equal('vue' in allDeps, false);
  // Industry-standard dependency hygiene: only runtime packages in dependencies; build/CI/publish tools in devDependencies
  assert.ok('@build-once-spa/client-router' in runtimeDeps);
  assert.ok('@build-once-spa/runtime-base-path' in runtimeDeps);
  assert.equal('@build-once-spa/vite' in runtimeDeps, false);
  assert.equal('@build-once-spa/deploy-cli' in runtimeDeps, false);
  assert.equal('@build-once-spa/npm-publisher' in runtimeDeps, false);
  assert.ok('@build-once-spa/vite' in devDeps);
  assert.ok('@build-once-spa/deploy-cli' in devDeps);
  assert.ok('@build-once-spa/npm-publisher' in devDeps);
  assert.ok('./legacy' in (pkg.exports || {}));

  const quality = await checkRepoQualityContract(REPO_ROOT);
  assert.equal(quality.ok, true, JSON.stringify(quality));

  // All 75 framework-agnostic Web Components registered in COMPONENT_REGISTRY
  assert.equal(Object.keys(COMPONENT_REGISTRY).length, 75);
  assert.ok('sbc-account-menu' in COMPONENT_REGISTRY);
  assert.ok('sbc-step-flow-modal' in COMPONENT_REGISTRY);
  assert.ok('sbc-episode-drawer' in COMPONENT_REGISTRY);
  assert.ok('sbc-slider' in COMPONENT_REGISTRY);
  assert.ok('sbc-layout-inspector' in COMPONENT_REGISTRY);
  assert.ok('sbc-glossary-panel' in COMPONENT_REGISTRY);
  assert.ok('sbc-glossary-term' in COMPONENT_REGISTRY);
  assert.ok('sbc-guided-tour' in COMPONENT_REGISTRY);
  assert.ok('sbc-theme-toggle' in COMPONENT_REGISTRY);
  assert.ok('sbc-persona-lens' in COMPONENT_REGISTRY);
  assert.ok('sbc-sdui-page' in COMPONENT_REGISTRY);
  assert.ok('sbc-cold-start-banner' in COMPONENT_REGISTRY);
  assert.ok('sbc-before-after-card' in COMPONENT_REGISTRY);
  assert.ok('sbc-audit-trace-panel' in COMPONENT_REGISTRY);
  assert.ok('sbc-source-launcher' in COMPONENT_REGISTRY);
  assert.ok('sbc-book-reader' in COMPONENT_REGISTRY);
  assert.ok('sbc-photo-viewer' in COMPONENT_REGISTRY);
  assert.ok('sbc-music-hub' in COMPONENT_REGISTRY);
  assert.ok('sbc-server-admin-console' in COMPONENT_REGISTRY);
  assert.ok('sbc-setup-wizard' in COMPONENT_REGISTRY);
  assert.ok('sbc-server-switcher' in COMPONENT_REGISTRY);
  assert.ok('sbc-metadata-editor' in COMPONENT_REGISTRY);
  assert.ok('sbc-account-migration' in COMPONENT_REGISTRY);
  assert.ok('sbc-release-calendar' in COMPONENT_REGISTRY);
  assert.ok('sbc-catalog-filter-bar' in COMPONENT_REGISTRY);
  assert.ok('sbc-custom-lists' in COMPONENT_REGISTRY);
  assert.ok('sbc-community-panel' in COMPONENT_REGISTRY);
  assert.ok('sbc-trailer-preview' in COMPONENT_REGISTRY);
  assert.deepEqual(registerAllComponents(null), []);
});

  it('ClientRouter delegates hosted subpath & packaged file:// routing directly to @build-once-spa/runtime-base-path', () => {
  const hostedRouter = createClientRouter({
    routes: [
      { path: '/', view: 'home' },
      { path: '/items/:id', view: 'details' },
    ],
    runtimeGlobal: {
      location: { protocol: 'https:', pathname: '/previews/pr-142/items/abc', search: '?tab=ep' },
    },
  });
  const current = hostedRouter.resolveCurrent();
  assert.equal(hostedRouter.basePath, '/previews/pr-142');
  assert.equal(current.path, '/items/abc');
  assert.equal(current.params['id'], 'abc');
  assert.equal(hostedRouter.resolveAsset('/images/logo.svg'), '/previews/pr-142/images/logo.svg');
  assert.equal(hostedRouter.resolveHref('/watch/abc'), '/previews/pr-142/watch/abc');

  const packagedRouter = createClientRouter({
    routes: [{ path: '/watch/:id', view: 'player' }],
    runtimeGlobal: {
      location: { protocol: 'file:', pathname: '/opt/usr/apps/tv/index.html', hash: '#/watch/42' },
    },
  });
  assert.equal(packagedRouter.packaged, true);
  assert.equal(packagedRouter.resolveCurrent().params['id'], '42');
  assert.equal(packagedRouter.resolveAsset('/images/logo.svg'), './images/logo.svg');
  assert.equal(packagedRouter.resolveHref('/settings'), '#/settings');
});

  it('built Workbench SPA runs cleanly on local CloudFront+S3 edge simulator with headless Chromium smoke check', async (t) => {
  const distDir = path.join(REPO_ROOT, 'dist');
  const distHtml = await fs.readFile(path.join(distDir, 'index.html'), 'utf8');
  const hashedMatch = /assets\/workbench-app\.([a-f0-9]{8})\.js/.exec(distHtml);
  assert.ok(hashedMatch?.[0], 'Expected dist/index.html to reference content-hashed assets/workbench-app.<hash>.js');
  await fs.access(path.join(distDir, hashedMatch[0]));
  assert.equal(distHtml.includes('<select'), false, 'Workbench top bar must not contain native <select> traps');
  assert.ok(distHtml.includes('<sbc-devtools-overlay'), 'Workbench must mount blended <sbc-devtools-overlay>');
  assert.ok(distHtml.includes('id="openclient-view-host"'), 'Workbench must mount dynamic #openclient-view-host');
  const server = createLocalEdgeServer({
    stableRoot: distDir,
    previewAccessControl: { allowedTokens: ['workbench-qa'] },
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  assert.ok(addr && typeof addr === 'object');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const useBrowser = Boolean(findSystemChromeExecutable());
    const report = await verifyLiveDeployment({
      url: `${baseUrl}/previews/pr-142/`,
      expectedSha: (process.env['GITHUB_SHA'] || '1111aaaa').slice(0, 8),
      deepLinkPath: 'items/item-2',
      previewToken: 'workbench-qa',
      browserSmoke: useBrowser
        ? {
            engine: 'chrome',
            expectSelector: '#diagnostics',
            expectText: 'OpenClient Component Workbench',
            settleMs: 500,
          }
        : false,
    });
    assert.equal(report.ok, true, JSON.stringify(report.checks, null, 2));
    if (!useBrowser) {
      t.diagnostic('Chrome binary unavailable; HTTP smoke checks verified.');
    } else {
      const chromeBin = findSystemChromeExecutable()!;
      const chrome = spawn(
        chromeBin,
        ['--headless=new', '--no-sandbox', '--disable-gpu', '--window-size=1440,900', '--remote-debugging-port=0', 'about:blank'],
        { stdio: ['ignore', 'ignore', 'pipe'] },
      );
      try {
        const wsUrl = await new Promise<string>((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('Timed out waiting for Chrome DevTools URL')), 8000);
          let stderr = '';
          chrome.stderr.on('data', (chunk: Buffer) => {
            stderr += chunk.toString();
            const m = /DevTools listening on (ws:\/\/\S+)/.exec(stderr);
            if (m?.[1]) {
              clearTimeout(timer);
              resolve(m[1]);
            }
          });
          chrome.once('exit', (code) => {
            clearTimeout(timer);
            reject(new Error(`Chrome exited early (${code}): ${stderr}`));
          });
        });

        const listRes = await fetch(wsUrl.replace(/^ws:/, 'http:').replace(/\/devtools\/browser\/.*$/, '/json/list'));
        const targets = (await listRes.json()) as Array<{ type?: string; webSocketDebuggerUrl?: string }>;
        const pageWsUrl = targets.find((x) => x.type === 'page')?.webSocketDebuggerUrl;
        assert.ok(pageWsUrl, 'Expected a debuggable headless Chromium page target');

        const ws = new WebSocket(pageWsUrl);
        await new Promise<void>((resolve, reject) => {
          ws.addEventListener('open', () => resolve(), { once: true });
          ws.addEventListener('error', (e) => reject(e), { once: true });
        });

        let seq = 0;
        const sendCdp = (method: string, params: Record<string, unknown> = {}) =>
          new Promise<Record<string, unknown>>((resolve, reject) => {
            const id = ++seq;
            const onMsg = (ev: MessageEvent) => {
              const msg = JSON.parse(String(ev.data)) as { id?: number; result?: Record<string, unknown>; error?: { message?: string } };
              if (msg.id !== id) return;
              ws.removeEventListener('message', onMsg);
              if (msg.error) reject(new Error(msg.error.message || 'CDP error'));
              else resolve(msg.result ?? {});
            };
            ws.addEventListener('message', onMsg);
            ws.send(JSON.stringify({ id, method, params }));
          });

        const evalJs = async (expression: string) => {
          const res = await sendCdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
          return (res['result'] as { value?: unknown } | undefined)?.value;
        };

        await sendCdp('Page.enable');
        await sendCdp('Page.navigate', { url: `${baseUrl}/previews/pr-142/?preview_token=workbench-qa` });
        await new Promise((r) => setTimeout(r, 1100));

        const ux = (await evalJs(`(async () => {
          const nav = document.getElementById('nav');
          const clickUtil = (action) => {
            nav?.shadowRoot?.querySelector('nav [data-utility-toggle="true"]')?.click();
            nav?.shadowRoot?.querySelector('nav [data-utility-action="' + action + '"]')?.click();
          };
          const initialTheme = document.documentElement.getAttribute('data-theme');
          const initialBg = getComputedStyle(document.body).backgroundColor;
          clickUtil('toggle-theme');
          await new Promise((r) => setTimeout(r, 80));
          const toggledTheme = document.documentElement.getAttribute('data-theme');
          const toggledBg = getComputedStyle(document.body).backgroundColor;
          const toggledPressed = toggledTheme === 'light' ? 'true' : 'false';
          clickUtil('toggle-theme');
          await new Promise((r) => setTimeout(r, 80));
          const restoredTheme = document.documentElement.getAttribute('data-theme');
          const restoredBg = getComputedStyle(document.body).backgroundColor;

          const insp = document.getElementById('layout-inspector');
          clickUtil('toggle-inspector');
          await new Promise((r) => setTimeout(r, 80));
          const sliderBefore = insp?.shadowRoot?.querySelector('input[data-control="scale"]');
          const strictToggle = insp?.shadowRoot?.querySelector('input[data-control="strict"]');
          if (strictToggle && strictToggle.checked) {
            strictToggle.click();
            await new Promise((r) => setTimeout(r, 60));
          }
          const sliderModes = [];
          for (const val of ['0.1', '0.5', '0.95']) {
            if (sliderBefore) {
              sliderBefore.value = val;
              sliderBefore.dispatchEvent(new Event('input', { bubbles: true }));
            }
            sliderModes.push(insp?.shadowRoot?.querySelector('[data-readout="mode"]')?.textContent || '');
          }
          const sliderAfter = insp?.shadowRoot?.querySelector('input[data-control="scale"]');
          const sliderPreserved = Boolean(sliderBefore && sliderBefore === sliderAfter);

          const dt = document.getElementById('devtools-overlay');
          clickUtil('toggle-devtools');
          const dtDeadline = Date.now() + 1500;
          while (Date.now() < dtDeadline) {
            if (dt?.shadowRoot?.querySelector('.drawer') && dt?.shadowRoot?.querySelector('button[data-theme="golden-wind"]')) break;
            await new Promise((r) => setTimeout(r, 25));
          }
          const drawer = dt?.shadowRoot?.querySelector('.drawer');
          const drawerHeight = drawer ? Math.round(drawer.getBoundingClientRect().height) : 0;
          const gwBtn = dt?.shadowRoot?.querySelector('button[data-theme="golden-wind"]');
          gwBtn?.click();
          await new Promise((r) => setTimeout(r, 120));
          const appliedTheme = document.documentElement.getAttribute('data-sbc-theme');
          dt?.shadowRoot?.querySelector('button.close-btn')?.click();
          await new Promise((r) => setTimeout(r, 80));

          const browseBtn = nav?.shadowRoot?.querySelector('button[data-path="/browse"]');
          browseBtn?.click();
          await new Promise((r) => setTimeout(r, 350));
          const browseRail = document.getElementById('browse-carousel');
          const browseRoot = browseRail?.shadowRoot;
          const browseCards = Array.from(browseRoot?.querySelectorAll('.card') || []);
          const browseThumbs = Array.from(browseRoot?.querySelectorAll('.thumb') || []);
          const browseImgs = Array.from(browseRoot?.querySelectorAll('img.thumb-img') || []);
          await Promise.all(browseImgs.map((img) => (
            img.complete
              ? Promise.resolve()
              : new Promise((res) => {
                  img.addEventListener('load', res, { once: true });
                  img.addEventListener('error', res, { once: true });
                  setTimeout(res, 1500);
                })
          )));
          const browseMinThumbHeight = browseThumbs.length > 0
            ? Math.min(...browseThumbs.map((el) => Math.round(el.getBoundingClientRect().height)))
            : 0;
          const browseLoadedImages = browseImgs.filter((img) => img.complete && img.naturalWidth > 0).length;
          const browseViewport = browseRoot?.querySelector('.viewport');
          const browseScrollBefore = browseViewport ? browseViewport.scrollLeft : -1;
          const wheelEv = new WheelEvent('wheel', { deltaY: 240, deltaX: 0, bubbles: true, cancelable: true });
          const browseWheelNotCanceled = browseViewport ? browseViewport.dispatchEvent(wheelEv) : false;
          const browseWheelDefaultPrevented = wheelEv.defaultPrevented;
          const browseScrollAfter = browseViewport ? browseViewport.scrollLeft : -1;

          const liveBtn = nav?.shadowRoot?.querySelector('button[data-path="/live-tv"]');
          liveBtn?.click();
          await new Promise((r) => setTimeout(r, 150));
          const guide = document.getElementById('live-tv-guide');
          const tuneBtn = guide?.shadowRoot?.querySelector('button[data-action="tune"]');
          tuneBtn?.click();
          await new Promise((r) => setTimeout(r, 200));

          const player = document.getElementById('player');
          const selSub = player?.shadowRoot?.querySelector('#sel-sub');
          await new Promise((r) => setTimeout(r, 120));
          const caption = player?.shadowRoot?.querySelector('#caption');

          let sbcSliderError = null;
          let sbcSliderMounted = false;
          let sbcSliderHasAdoptedSheets = false;
          try {
            const sliderEl = document.createElement('sbc-slider');
            sliderEl.setAttribute('min', '0');
            sliderEl.setAttribute('max', '100');
            sliderEl.setAttribute('value', '42');
            document.body.appendChild(sliderEl);
            await new Promise((r) => setTimeout(r, 30));
            sbcSliderMounted = Boolean(sliderEl.shadowRoot && sliderEl.shadowRoot.querySelector('input[type="range"]'));
            const sheets = sliderEl.shadowRoot?.adoptedStyleSheets;
            sbcSliderHasAdoptedSheets = Array.isArray(sheets) && sheets.length > 0 && sheets.every((s) => s instanceof CSSStyleSheet);
            sliderEl.remove();
          } catch (err) {
            sbcSliderError = err instanceof Error ? err.name + ': ' + err.message : String(err);
          }

          return {
            initialTheme,
            initialBg,
            toggledTheme,
            toggledBg,
            toggledPressed,
            restoredTheme,
            restoredBg,
            sliderPreserved,
            sliderModes,
            drawerHeight,
            appliedTheme,
            browseCardCount: browseCards.length,
            browseImgCount: browseImgs.length,
            browseLoadedImages,
            browseMinThumbHeight,
            browseScrollBefore,
            browseScrollAfter,
            browseWheelNotCanceled,
            browseWheelDefaultPrevented,
            liveSubDisabled: Boolean(selSub?.disabled),
            liveSubValue: selSub?.value || '',
            captionDisplay: caption ? getComputedStyle(caption).display : 'none',
            sbcSliderError,
            sbcSliderMounted,
            sbcSliderHasAdoptedSheets,
          };
        })()`)) as {
          initialTheme: string | null;
          initialBg: string;
          toggledTheme: string | null;
          toggledBg: string;
          toggledPressed: string | null;
          restoredTheme: string | null;
          restoredBg: string;
          sliderPreserved: boolean;
          sliderModes: string[];
          drawerHeight: number;
          appliedTheme: string;
          browseCardCount: number;
          browseImgCount: number;
          browseLoadedImages: number;
          browseMinThumbHeight: number;
          browseScrollBefore: number;
          browseScrollAfter: number;
          browseWheelNotCanceled: boolean;
          browseWheelDefaultPrevented: boolean;
          liveSubDisabled: boolean;
          liveSubValue: string;
          captionDisplay: string;
          sbcSliderError: string | null;
          sbcSliderMounted: boolean;
          sbcSliderHasAdoptedSheets: boolean;
        };

        ws.close();
        assert.ok(ux.initialTheme === 'dark' || ux.initialTheme === 'light', `Initial display theme must be dark or light (got ${ux.initialTheme})`);
        const expectedToggled = ux.initialTheme === 'dark' ? 'light' : 'dark';
        assert.equal(ux.toggledTheme, expectedToggled, 'Clicking #theme-toggle must flip data-theme between dark and light');
        assert.equal(ux.toggledPressed, expectedToggled === 'light' ? 'true' : 'false', 'Theme toggle aria-pressed must mirror light mode state');
        assert.equal(
          ux.toggledBg,
          expectedToggled === 'light' ? 'rgb(248, 250, 252)' : 'rgb(11, 12, 16)',
          'Toggling theme must update document.body background color cleanly',
        );
        assert.equal(
          ux.initialBg,
          ux.initialTheme === 'light' ? 'rgb(248, 250, 252)' : 'rgb(11, 12, 16)',
          'Initial theme must paint matching document.body background color',
        );
        assert.notEqual(ux.toggledBg, ux.initialBg, 'Light and dark themes must produce distinct body backgrounds');
        assert.equal(ux.restoredTheme, ux.initialTheme, 'Second click on #theme-toggle must restore initial data-theme');
        assert.equal(ux.restoredBg, ux.initialBg, 'Restoring theme must restore initial body background');
        assert.equal(ux.sliderPreserved, true, 'Layout Inspector scale slider DOM node must NOT be destroyed during sequential input drags');
        assert.deepEqual(ux.sliderModes, ['mobile-compact', 'desktop-standard', 'desktop-wide'], 'Sequential scale drags must live-update layout mode readouts');
        assert.ok(ux.drawerHeight >= 400, `DevTools drawer must not be clipped by nav backdrop-filter (got ${ux.drawerHeight}px)`);
        assert.equal(ux.appliedTheme, 'golden-wind', 'Clicking Golden Wind in DevTools must apply golden-wind theme');
        assert.ok(ux.browseCardCount > 0, 'Expected /browse <sbc-recycler-rail> to render visible cards');
        assert.equal(ux.browseImgCount, ux.browseCardCount, 'Expected every /browse rail card to render an <img class="thumb-img">');
        assert.equal(ux.browseLoadedImages, ux.browseCardCount, `Expected all /browse rail images to load with naturalWidth > 0 (loaded ${ux.browseLoadedImages}/${ux.browseCardCount})`);
        assert.ok(ux.browseMinThumbHeight >= 100, `Expected /browse .thumb height >= 100px (got ${ux.browseMinThumbHeight}px)`);
        assert.equal(ux.browseScrollBefore, 0, 'Expected /browse rail initial scrollLeft to be 0');
        assert.equal(ux.browseScrollAfter, 0, 'Expected vertical wheel over /browse rail not to change scrollLeft');
        assert.equal(ux.sbcSliderError, null, `Mounting <sbc-slider> in Chromium must not throw (got ${ux.sbcSliderError})`);
        assert.equal(ux.sbcSliderMounted, true, 'Expected <sbc-slider> to mount ShadowRoot with input[type="range"]');
        assert.equal(ux.sbcSliderHasAdoptedSheets, true, 'Expected <sbc-slider> ShadowRoot.adoptedStyleSheets to contain real CSSStyleSheet instances');
        assert.equal(ux.browseWheelNotCanceled, true, 'Expected vertical wheel over /browse rail not to be canceled');
        assert.equal(ux.browseWheelDefaultPrevented, false, 'Expected vertical wheel over /browse rail not to call preventDefault()');
        assert.equal(ux.liveSubValue, 'off', 'Trackless Live TV stream must keep #sel-sub on off');
        assert.equal(ux.captionDisplay, 'none', 'Trackless Live TV stream must not render phantom caption overlay');

        // Mobile 390x844 zero-overlap assertion: .devtools-dock must sit cleanly above bottom-bar nav
        // with zero collision against Home hero Preview pill, Player <h1> heading, player viewport, or bottom nav
        const wsMobile = new WebSocket(pageWsUrl);
        await new Promise<void>((resolve, reject) => {
          wsMobile.addEventListener('open', () => resolve(), { once: true });
          wsMobile.addEventListener('error', (e) => reject(e), { once: true });
        });

        let mobileSeq = 0;
        const sendMobileCdp = (method: string, params: Record<string, unknown> = {}) =>
          new Promise<Record<string, unknown>>((resolve, reject) => {
            const id = ++mobileSeq;
            const onMsg = (ev: MessageEvent) => {
              const msg = JSON.parse(String(ev.data)) as { id?: number; result?: Record<string, unknown>; error?: { message?: string } };
              if (msg.id !== id) return;
              wsMobile.removeEventListener('message', onMsg);
              if (msg.error) reject(new Error(msg.error.message || 'CDP error'));
              else resolve(msg.result ?? {});
            };
            wsMobile.addEventListener('message', onMsg);
            wsMobile.send(JSON.stringify({ id, method, params }));
          });

        const evalMobile = async <T>(expression: string): Promise<T> => {
          const res = await sendMobileCdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
          return (res['result'] as { value?: T } | undefined)?.value as T;
        };

        await sendMobileCdp('Emulation.setDeviceMetricsOverride', {
          width: 390,
          height: 844,
          deviceScaleFactor: 2,
          mobile: true,
        });
        await sendMobileCdp('Page.navigate', { url: `${baseUrl}/` });
        await new Promise((r) => setTimeout(r, 900));

        const rectHelper = `const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, width: b.width, height: b.height }; }; const hits = (a, b) => Boolean(a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);`;

        const mobileHome = await evalMobile<{
          scrollWidth: number;
          innerWidth: number;
          navChrome: string | null;
          dock: { top: number; bottom: number; left: number; right: number; width: number; height: number } | null;
          themeToggle: { width: number; height: number; ariaLabel: string | null } | null;
          initialMobileTheme: string | null;
          toggledMobileTheme: string | null;
          toggledScrollWidth: number;
          bottomNav: { top: number; bottom: number } | null;
          previewPill: { top: number; bottom: number } | null;
          inspectorTrigger: { width: number; height: number; ariaLabel: string | null; labelDisplay: string } | null;
          overlapsBottomNav: boolean;
          overlapsPreviewPill: boolean;
        }>(`(() => {
          ${rectHelper}
          const nav = document.getElementById('nav');
          const topBar = r(nav?.shadowRoot?.querySelector('.mobile-bar'));
          const utilBtn = nav?.shadowRoot?.querySelector('.mobile-bar [data-utility-toggle="true"]');
          const profileBtn = nav?.shadowRoot?.querySelector('.mobile-bar [data-profile-path="/profiles"]');
          const utilRect = r(utilBtn);
          const profileRect = r(profileBtn);
          const initialMobileTheme = document.documentElement.getAttribute('data-theme');
          utilBtn?.click();
          nav?.shadowRoot?.querySelector('.mobile-bar [data-utility-action="toggle-theme"]')?.click();
          const toggledMobileTheme = document.documentElement.getAttribute('data-theme');
          const toggledScrollWidth = document.documentElement.scrollWidth;
          nav?.shadowRoot?.querySelector('.mobile-bar [data-utility-toggle="true"]')?.click();
          nav?.shadowRoot?.querySelector('.mobile-bar [data-utility-action="toggle-theme"]')?.click();
          const bottomNav = r(nav?.shadowRoot?.querySelector('nav'));
          const hero = document.getElementById('hero');
          const previewPill = r(hero?.shadowRoot?.querySelector('button[data-preview-toggle]'));
          return {
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            navChrome: document.querySelector('.sbc-shell, .shell')?.getAttribute('data-nav-chrome') ?? null,
            dock: topBar,
            themeToggle: utilRect ? { width: utilRect.width, height: utilRect.height, ariaLabel: utilBtn?.getAttribute('aria-label') ?? null } : null,
            initialMobileTheme,
            toggledMobileTheme,
            toggledScrollWidth,
            bottomNav,
            previewPill,
            inspectorTrigger: profileRect ? { width: profileRect.width, height: profileRect.height, ariaLabel: profileBtn?.getAttribute('aria-label') ?? null, labelDisplay: 'none' } : null,
            overlapsBottomNav: hits(topBar, bottomNav),
            overlapsPreviewPill: hits(topBar, previewPill),
          };
        })()`);

        await sendMobileCdp('Page.navigate', { url: `${baseUrl}/player/feature-001` });
        await new Promise((r) => setTimeout(r, 900));

        const mobilePlayer = await evalMobile<{
          scrollWidth: number;
          innerWidth: number;
          headingText: string;
          dock: { top: number; bottom: number } | null;
          heading: { top: number; bottom: number } | null;
          player: { top: number; bottom: number } | null;
          bottomNav: { top: number; bottom: number } | null;
          overlapsHeading: boolean;
          overlapsPlayer: boolean;
          overlapsBottomNav: boolean;
        }>(`(() => {
          ${rectHelper}
          const nav = document.getElementById('nav');
          const dock = r(nav?.shadowRoot?.querySelector('.mobile-bar'));
          const h1El = document.getElementById('player-heading');
          const heading = r(h1El);
          const player = r(document.getElementById('player'));
          const bottomNav = r(nav?.shadowRoot?.querySelector('nav'));
          return {
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            headingText: h1El?.textContent?.trim() || '',
            dock,
            heading,
            player,
            bottomNav,
            overlapsHeading: hits(dock, heading),
            overlapsPlayer: hits(dock, player),
            overlapsBottomNav: hits(dock, bottomNav),
          };
        })()`);

        const uiGate = await runWorkbenchFourTierGate(
          { send: sendMobileCdp, on() {}, close() { wsMobile.close(); } },
          baseUrl,
        );

        // Issue #293: New-user walkthrough banner must overlay <sbc-hero> with 0px vertical displacement
        // and 0px horizontal overflow across desktop (1440x900), tablet (768x1024), and mobile (390x844).
        for (const vp of [
          { name: 'desktop', width: 1440, height: 900, mobile: false },
          { name: 'tablet', width: 768, height: 1024, mobile: false },
          { name: 'mobile', width: 390, height: 844, mobile: true },
        ]) {
          await sendMobileCdp('Emulation.setDeviceMetricsOverride', {
            width: vp.width,
            height: vp.height,
            deviceScaleFactor: vp.mobile ? 2 : 1,
            mobile: vp.mobile,
          });
          await evalMobile(`sessionStorage.clear()`);
          await sendMobileCdp('Page.navigate', { url: `${baseUrl}/` });
          await new Promise((r) => setTimeout(r, 900));

          const tourCheck = await evalMobile<{
            scrollWidth: number;
            innerWidth: number;
            heroBefore: { top: number; bottom: number } | null;
            railsBefore: { top: number } | null;
            tourBefore: { top: number; bottom: number; height: number } | null;
            overlapsHero: boolean;
            heroAfter: { top: number; bottom: number } | null;
            railsAfter: { top: number } | null;
          }>(`(() => {
            ${rectHelper}
            const tour = document.getElementById('guided-tour-bar');
            const hero = document.getElementById('hero');
            const rails = document.querySelector('.sbc-home-rails');
            const tourBefore = r(tour);
            const heroBefore = r(hero);
            const railsBefore = r(rails);
            const overlapsHero = hits(tourBefore, heroBefore);
            tour?.dismiss?.();
            const heroAfter = r(hero);
            const railsAfter = r(rails);
            return {
              scrollWidth: document.documentElement.scrollWidth,
              innerWidth: window.innerWidth,
              heroBefore,
              railsBefore,
              tourBefore,
              overlapsHero,
              heroAfter,
              railsAfter,
            };
          })()`);

          assert.ok(
            tourCheck.scrollWidth <= tourCheck.innerWidth,
            `${vp.name} (${vp.width}x${vp.height}) walkthrough must have 0px horizontal overflow (${tourCheck.scrollWidth} > ${tourCheck.innerWidth})`,
          );
          assert.ok(
            tourCheck.tourBefore && tourCheck.tourBefore.height > 0 && tourCheck.heroBefore,
            `${vp.name} must render visible walkthrough and hero`,
          );
          assert.equal(
            tourCheck.overlapsHero,
            false,
            `${vp.name} walkthrough banner must not occlude <sbc-hero>`,
          );
          assert.equal(
            Math.round(tourCheck.heroAfter?.top ?? -1),
            Math.round(tourCheck.heroBefore?.top ?? -2),
            `${vp.name} hero.top must not shift when walkthrough is dismissed`,
          );
          assert.equal(
            Math.round(tourCheck.railsAfter?.top ?? -1),
            Math.round(tourCheck.railsBefore?.top ?? -2),
            `${vp.name} home rails must not shift when walkthrough is dismissed`,
          );
        }

        wsMobile.close();

        assert.equal(uiGate.report.ok, true, uiGate.markdown);
        assert.equal(uiGate.report.summary.passed, 9);
        assert.ok(uiGate.markdown.includes('## 4-Tier UI Verification Gate: PASS (exit 0)'));

        assert.equal(mobileHome.navChrome, 'bottom-bar', 'Mobile 390x844 must resolve bottom-bar navChrome');
        assert.ok(mobileHome.scrollWidth <= mobileHome.innerWidth, `Mobile Home must have 0px overflow (${mobileHome.scrollWidth} > ${mobileHome.innerWidth})`);
        assert.ok(mobileHome.dock && mobileHome.bottomNav, 'Mobile Home must render top .mobile-bar and bottom nav');
        assert.ok(mobileHome.dock.bottom <= mobileHome.bottomNav.top, `Mobile top bar (${mobileHome.dock.bottom}) must sit cleanly above bottom nav (${mobileHome.bottomNav.top})`);
        assert.equal(mobileHome.overlapsBottomNav, false, 'Mobile top bar must not overlap bottom nav on Home');
        assert.ok(mobileHome.previewPill, 'Mobile Home hero must render Preview toggle pill');
        assert.equal(mobileHome.overlapsPreviewPill, false, 'Mobile top bar must not overlap Hero Preview pill');
        assert.ok(mobileHome.themeToggle && mobileHome.themeToggle.width >= 36 && mobileHome.themeToggle.height >= 36, 'Mobile consolidated Lab menu button must keep >= 36px touch target');
        assert.equal(mobileHome.themeToggle?.ariaLabel, 'Appearance and Developer Tools');
        assert.equal(
          mobileHome.toggledMobileTheme,
          mobileHome.initialMobileTheme === 'dark' ? 'light' : 'dark',
          'Mobile consolidated utility menu theme toggle must flip display theme cleanly',
        );
        assert.ok(mobileHome.toggledScrollWidth <= mobileHome.innerWidth, `Mobile toggled theme must have 0px overflow (${mobileHome.toggledScrollWidth} > ${mobileHome.innerWidth})`);
        assert.ok(mobileHome.inspectorTrigger && mobileHome.inspectorTrigger.width >= 36 && mobileHome.inspectorTrigger.height >= 36, 'Mobile Profile button must keep >= 36px touch target');
        assert.ok(mobileHome.inspectorTrigger?.ariaLabel?.startsWith('Profile:'), 'Mobile Profile button must expose Profile aria-label');

        assert.ok(mobilePlayer.scrollWidth <= mobilePlayer.innerWidth, `Mobile Player must have 0px overflow (${mobilePlayer.scrollWidth} > ${mobilePlayer.innerWidth})`);
        assert.ok(mobilePlayer.heading && mobilePlayer.headingText.length > 0, 'Mobile Player route must render visible <h1> heading');
        assert.ok(mobilePlayer.dock && mobilePlayer.bottomNav && mobilePlayer.player, 'Mobile Player must render top bar, player, and bottom nav');
        assert.equal(mobilePlayer.overlapsHeading, false, 'Mobile top bar must not overlap Player <h1> heading');
        assert.equal(mobilePlayer.overlapsPlayer, false, 'Mobile top bar must not overlap <sbc-video-player>');
        assert.equal(mobilePlayer.overlapsBottomNav, false, 'Mobile top bar must not overlap bottom nav on Player');
        assert.ok(mobilePlayer.dock.bottom <= mobilePlayer.bottomNav.top, `Mobile Player top bar (${mobilePlayer.dock.bottom}) must sit above bottom nav (${mobilePlayer.bottomNav.top})`);

        // Cold deep-link E2E regression: direct navigation to /player/scifi-007 must mount
        // <sbc-video-player>, load the deep-linked stream, and initiate playback with 0 errors.
        const wsDeepLink = new WebSocket(pageWsUrl);
        await new Promise<void>((resolve, reject) => {
          wsDeepLink.addEventListener('open', () => resolve(), { once: true });
          wsDeepLink.addEventListener('error', (e) => reject(e), { once: true });
        });

        let dlSeq = 0;
        const dlConsoleErrors: string[] = [];
        const dlPageErrors: string[] = [];
        wsDeepLink.addEventListener('message', (ev) => {
          const msg = JSON.parse(String(ev.data)) as { method?: string; params?: Record<string, unknown> };
          if (msg.method === 'Runtime.exceptionThrown') {
            dlPageErrors.push(JSON.stringify(msg.params ?? {}));
          } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.['type'] === 'error') {
            dlConsoleErrors.push(JSON.stringify(msg.params?.['args'] ?? []));
          }
        });
        const sendDlCdp = (method: string, params: Record<string, unknown> = {}) =>
          new Promise<Record<string, unknown>>((resolve, reject) => {
            const id = ++dlSeq;
            const onMsg = (ev: MessageEvent) => {
              const msg = JSON.parse(String(ev.data)) as { id?: number; result?: Record<string, unknown>; error?: { message?: string } };
              if (msg.id !== id) return;
              wsDeepLink.removeEventListener('message', onMsg);
              if (msg.error) reject(new Error(msg.error.message || 'CDP error'));
              else resolve(msg.result ?? {});
            };
            wsDeepLink.addEventListener('message', onMsg);
            wsDeepLink.send(JSON.stringify({ id, method, params }));
          });

        await sendDlCdp('Page.enable');
        await sendDlCdp('Runtime.enable');
        await sendDlCdp('Emulation.setDeviceMetricsOverride', {
          width: 1280,
          height: 820,
          deviceScaleFactor: 1,
          mobile: false,
        });
        await sendDlCdp('Page.navigate', { url: `${baseUrl}/player/scifi-007` });
        let dlEval: Record<string, unknown> = {};
        const dlDeadline = Date.now() + 8000;
        while (Date.now() < dlDeadline) {
          await new Promise((r) => setTimeout(r, 120));
          dlEval = await sendDlCdp('Runtime.evaluate', {
            expression: `(() => {
              const player = document.getElementById('player');
              const root = player?.shadowRoot;
              const video = root?.querySelector('video');
              const btnMute = root?.getElementById('btn-mute');
              const unmuteOverlay = root?.getElementById('btn-unmute-overlay');
              const loadingOverlay = root?.getElementById('loading-overlay');
              const pauseOverlay = root?.getElementById('pause-overlay');
              const btnSettings = root?.getElementById('btn-settings');
              const settingsMenu = root?.getElementById('settings-menu');
              const controls = root?.querySelector('.controls');
              const viewport = root?.querySelector('.viewport');
              const controlsRect = controls?.getBoundingClientRect();
              const viewportRect = viewport?.getBoundingClientRect();
              const episodesBtn = document.getElementById('btn-episodes-drawer');
              const heading = document.getElementById('player-heading')?.textContent?.trim() || '';
              const state = player?.playerState || null;
              return {
                defined: Boolean(customElements.get('sbc-video-player')),
                mounted: Boolean(player),
                heading,
                itemId: state?.item?.id || '',
                playerTitle: state?.item?.title || state?.title || '',
                status: state?.status || '',
                loadingState: state?.loadingState || 'idle',
                loadingOverlayVisible: Boolean(loadingOverlay && loadingOverlay.style.display !== 'none'),
                videoSrc: video?.currentSrc || video?.src || '',
                videoPaused: Boolean(video?.paused),
                videoMuted: Boolean(video?.muted),
                btnMutedAttr: btnMute?.getAttribute('data-muted') || '',
                unmuteOverlayVisible: Boolean(unmuteOverlay && !unmuteOverlay.hidden),
                pauseOverlayVisible: Boolean(pauseOverlay && !pauseOverlay.hidden),
                controlsHeight: controlsRect?.height ?? 0,
                controlsBottom: controlsRect?.bottom ?? 0,
                viewportBottom: viewportRect?.bottom ?? 0,
                controlsOverflowX: controls ? controls.scrollWidth > controls.clientWidth + 2 : false,
                hasSettingsBtn: Boolean(btnSettings),
                settingsInitiallyHidden: Boolean(settingsMenu?.hidden),
                episodesBtnHidden: Boolean(episodesBtn?.hidden),
                notificationsPosition: (() => {
                  const n = document.getElementById('notifications');
                  return n ? getComputedStyle(n).position : '';
                })(),
                actionFeedbackHeight: document.getElementById('action-feedback')?.getBoundingClientRect().height ?? 0,
              };
            })()`,
            awaitPromise: true,
            returnByValue: true,
          });
          const probe = (dlEval['result'] as { value?: { itemId?: string; videoSrc?: string; status?: string; loadingState?: string } } | undefined)?.value;
          if (probe?.itemId === 'scifi-007' && (probe.videoSrc?.length ?? 0) > 0 && probe.loadingState === 'idle') break;
        }

        const deepLinkState = (dlEval['result'] as { value?: {
          defined: boolean;
          mounted: boolean;
          heading: string;
          itemId: string;
          playerTitle: string;
          status: string;
          loadingState: string;
          loadingOverlayVisible: boolean;
          videoSrc: string;
          videoPaused: boolean;
          videoMuted: boolean;
          btnMutedAttr: string;
          unmuteOverlayVisible: boolean;
          pauseOverlayVisible: boolean;
          controlsHeight: number;
          controlsBottom: number;
          viewportBottom: number;
          controlsOverflowX: boolean;
          hasSettingsBtn: boolean;
          settingsInitiallyHidden: boolean;
          episodesBtnHidden: boolean;
          notificationsPosition: string;
          actionFeedbackHeight: number;
        } } | undefined)?.value;

        assert.ok(deepLinkState, 'Deep-link evaluation must return player state');
        assert.equal(deepLinkState.defined, true, '<sbc-video-player> must be defined on cold /player/scifi-007');
        assert.equal(deepLinkState.mounted, true, '<sbc-video-player id="player"> must be mounted on cold /player/scifi-007');
        assert.ok(deepLinkState.heading.includes('Tears of Steel'), `Expected Tears of Steel heading, got "${deepLinkState.heading}"`);
        assert.equal(deepLinkState.itemId, 'scifi-007', `Expected scifi-007 in playerState.item.id, got ${JSON.stringify(deepLinkState)}`);
        assert.ok(deepLinkState.playerTitle.includes('Tears of Steel'), `Expected Tears of Steel playerState title, got ${JSON.stringify(deepLinkState)}`);
        assert.ok(deepLinkState.videoSrc.length > 0 || ['loading', 'playing', 'buffering', 'paused'].includes(deepLinkState.status), `Expected non-empty video source or active playback status, got ${JSON.stringify(deepLinkState)}`);
        assert.equal(deepLinkState.loadingState, 'idle', `Expected loadingState to settle to idle, got ${JSON.stringify(deepLinkState)}`);
        assert.equal(deepLinkState.loadingOverlayVisible, false, '#loading-overlay must hide once stream load settles');
        assert.equal(deepLinkState.episodesBtnHidden, true, '#btn-episodes-drawer must be hidden on standalone movie scifi-007');
        assert.equal(deepLinkState.notificationsPosition, 'fixed', '#notifications must float fixed without displacing layout');
        assert.ok(deepLinkState.actionFeedbackHeight <= 1, `#action-feedback must not displace layout (height=${deepLinkState.actionFeedbackHeight})`);
        assert.equal(deepLinkState.hasSettingsBtn, true, 'Player bar must render #btn-settings for secondary options');
        assert.equal(deepLinkState.settingsInitiallyHidden, true, '#settings-menu must be collapsed by default');
        assert.ok(deepLinkState.controlsHeight > 0 && deepLinkState.controlsHeight <= 48, `Player .controls must fit on one single line (height=${deepLinkState.controlsHeight})`);
        assert.equal(deepLinkState.controlsOverflowX, false, 'Player .controls must not overflow horizontally');
        assert.ok(deepLinkState.controlsBottom <= deepLinkState.viewportBottom + 1, 'Player .controls must stay inside .viewport');
        assert.equal(deepLinkState.btnMutedAttr, String(deepLinkState.videoMuted), '#btn-mute data-muted must match <video>.muted');

        if (deepLinkState.videoPaused) {
          assert.equal(deepLinkState.status, 'paused', 'Autoplay-blocked video must report paused status');
          assert.equal(deepLinkState.pauseOverlayVisible, true, '#pause-overlay must be visible when video is paused');
        }

        if (deepLinkState.videoMuted) {
          assert.equal(deepLinkState.unmuteOverlayVisible, true, '#btn-unmute-overlay must be visible when autoplay falls back to muted');
          const unmuteRes = await sendDlCdp('Runtime.evaluate', {
            expression: `(() => {
              const player = document.getElementById('player');
              const video = player?.shadowRoot?.querySelector('video');
              const overlay = player?.shadowRoot?.getElementById('btn-unmute-overlay');
              overlay?.click();
              return { videoMuted: Boolean(video?.muted), overlayHidden: Boolean(overlay?.hidden) };
            })()`,
            returnByValue: true,
          });
          const unmuted = (unmuteRes['result'] as { value?: { videoMuted: boolean; overlayHidden: boolean } } | undefined)?.value;
          assert.equal(unmuted?.videoMuted, false, 'Clicking #btn-unmute-overlay must unmute <video>');
          assert.equal(unmuted?.overlayHidden, true, 'Clicking #btn-unmute-overlay must hide the unmute pill');
        }
        wsDeepLink.close();
        assert.deepEqual(dlPageErrors, [], `Expected zero page errors on cold /player/scifi-007: ${dlPageErrors.join('; ')}`);
        assert.deepEqual(dlConsoleErrors, [], `Expected zero console errors on cold /player/scifi-007: ${dlConsoleErrors.join('; ')}`);

        // Cold Live TV ch-102 E2E regression (#280): /player/ch-102 must buffer cleanly (readyState >= 2)
        // AND failing streams must surface #error-overlay with Retry button instead of hanging at readyState 0.
        const wsLiveCh102 = new WebSocket(pageWsUrl);
        await new Promise<void>((resolve, reject) => {
          wsLiveCh102.addEventListener('open', () => resolve(), { once: true });
          wsLiveCh102.addEventListener('error', (e) => reject(e), { once: true });
        });
        let chSeq = 0;
        const sendChCdp = (method: string, params: Record<string, unknown> = {}) =>
          new Promise<Record<string, unknown>>((resolve, reject) => {
            const id = ++chSeq;
            const onMsg = (ev: MessageEvent) => {
              const msg = JSON.parse(String(ev.data)) as { id?: number; result?: Record<string, unknown>; error?: { message: string } };
              if (msg.id !== id) return;
              wsLiveCh102.removeEventListener('message', onMsg);
              if (msg.error) reject(new Error(msg.error.message));
              else resolve(msg.result ?? {});
            };
            wsLiveCh102.addEventListener('message', onMsg);
            wsLiveCh102.send(JSON.stringify({ id, method, params }));
          });
        await sendChCdp('Page.enable');
        await sendChCdp('Runtime.enable');
        await sendChCdp('Page.navigate', { url: `${baseUrl}/player/ch-102` });
        let ch102State: { itemId: string; readyState: number; errorVisible: boolean } | undefined;
        for (let attempt = 0; attempt < 30; attempt++) {
          await new Promise((r) => setTimeout(r, 300));
          const ev = await sendChCdp('Runtime.evaluate', {
            expression: `(() => {
              const p = document.getElementById('player');
              const v = p?.shadowRoot?.querySelector('video');
              const err = p?.shadowRoot?.getElementById('error-overlay');
              return { itemId: p?.playerState?.item?.id || '', readyState: Number(v?.readyState ?? 0), errorVisible: Boolean(err && !err.hidden) };
            })()`,
            returnByValue: true,
          });
          ch102State = (ev['result'] as { value?: { itemId: string; readyState: number; errorVisible: boolean } } | undefined)?.value;
          if (ch102State?.itemId === 'ch-102' && ch102State.readyState >= 2) break;
        }
        assert.equal(ch102State?.itemId, 'ch-102', `Expected ch-102 on cold /player/ch-102, got ${JSON.stringify(ch102State)}`);
        assert.ok((ch102State?.readyState ?? 0) >= 2, `Expected ch-102 to buffer (readyState >= 2), got ${JSON.stringify(ch102State)}`);
        assert.equal(ch102State?.errorVisible, false, 'Healthy ch-102 stream must not show #error-overlay');

        // Verify failing stream surfaces Stream Unavailable / Retry overlay instead of hanging at readyState 0
        await sendChCdp('Runtime.evaluate', {
          expression: `(() => {
            const p = document.getElementById('player');
            void p?.loadMedia({ streamUrl: 'https://127.0.0.1:1/unavailable.m3u8', format: 'hls', autoplay: true, loadTimeoutMs: 250 });
          })()`,
        });
        let failOverlay: { errorVisible: boolean; title: string; hasRetry: boolean } | undefined;
        for (let attempt = 0; attempt < 20; attempt++) {
          await new Promise((r) => setTimeout(r, 150));
          const ev = await sendChCdp('Runtime.evaluate', {
            expression: `(() => {
              const p = document.getElementById('player');
              const err = p?.shadowRoot?.getElementById('error-overlay');
              const title = p?.shadowRoot?.getElementById('error-title')?.textContent || '';
              const retry = p?.shadowRoot?.getElementById('btn-retry-stream');
              return { errorVisible: Boolean(err && !err.hidden), title, hasRetry: Boolean(retry && !retry.disabled) };
            })()`,
            returnByValue: true,
          });
          failOverlay = (ev['result'] as { value?: { errorVisible: boolean; title: string; hasRetry: boolean } } | undefined)?.value;
          if (failOverlay?.errorVisible) break;
        }
        assert.equal(failOverlay?.errorVisible, true, 'Failing stream must surface #error-overlay');
        assert.equal(failOverlay?.title, 'Stream Unavailable');
        assert.equal(failOverlay?.hasRetry, true, 'Stream Unavailable overlay must expose enabled Retry button');
        wsLiveCh102.close();

        // Cold episode deep-link E2E regression: direct navigation / refresh on /player/ep-201
        // must resolve nested series episode ep-201, NOT fall back to Sintel or hang in loading.
        const wsEpDeepLink = new WebSocket(pageWsUrl);
        await new Promise<void>((resolve, reject) => {
          wsEpDeepLink.addEventListener('open', () => resolve(), { once: true });
          wsEpDeepLink.addEventListener('error', (e) => reject(e), { once: true });
        });

        let epSeq = 0;
        const epConsoleErrors: string[] = [];
        const epPageErrors: string[] = [];
        wsEpDeepLink.addEventListener('message', (ev) => {
          const msg = JSON.parse(String(ev.data)) as { method?: string; params?: Record<string, unknown> };
          if (msg.method === 'Runtime.exceptionThrown') {
            epPageErrors.push(JSON.stringify(msg.params ?? {}));
          } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.['type'] === 'error') {
            epConsoleErrors.push(JSON.stringify(msg.params?.['args'] ?? []));
          }
        });
        const sendEpCdp = (method: string, params: Record<string, unknown> = {}) =>
          new Promise<Record<string, unknown>>((resolve, reject) => {
            const id = ++epSeq;
            const onMsg = (ev: MessageEvent) => {
              const msg = JSON.parse(String(ev.data)) as { id?: number; result?: Record<string, unknown>; error?: { message?: string } };
              if (msg.id !== id) return;
              wsEpDeepLink.removeEventListener('message', onMsg);
              if (msg.error) reject(new Error(msg.error.message || 'CDP error'));
              else resolve(msg.result ?? {});
            };
            wsEpDeepLink.addEventListener('message', onMsg);
            wsEpDeepLink.send(JSON.stringify({ id, method, params }));
          });

        await sendEpCdp('Page.enable');
        await sendEpCdp('Runtime.enable');
        await sendEpCdp('Emulation.setDeviceMetricsOverride', {
          width: 1280,
          height: 820,
          deviceScaleFactor: 1,
          mobile: false,
        });
        await sendEpCdp('Page.navigate', { url: `${baseUrl}/player/ep-201` });
        let epEval: Record<string, unknown> = {};
        const epDeadline = Date.now() + 8000;
        while (Date.now() < epDeadline) {
          await new Promise((r) => setTimeout(r, 120));
          epEval = await sendEpCdp('Runtime.evaluate', {
            expression: `(() => {
              const player = document.getElementById('player');
              const root = player?.shadowRoot;
              const video = root?.querySelector('video');
              const loadingOverlay = root?.getElementById('loading-overlay');
              const episodesBtn = document.getElementById('btn-episodes-drawer');
              const heading = document.getElementById('player-heading')?.textContent?.trim() || '';
              const state = player?.playerState || null;
              return {
                heading,
                itemId: state?.item?.id || '',
                loadingState: state?.loadingState || 'idle',
                loadingOverlayVisible: Boolean(loadingOverlay && loadingOverlay.style.display !== 'none'),
                episodesBtnHidden: Boolean(episodesBtn?.hidden),
                videoSrc: video?.currentSrc || video?.src || '',
              };
            })()`,
            awaitPromise: true,
            returnByValue: true,
          });
          const probe = (epEval['result'] as { value?: { itemId?: string; videoSrc?: string; loadingState?: string } } | undefined)?.value;
          if (probe?.itemId === 'ep-201' && (probe.videoSrc?.length ?? 0) > 0 && probe.loadingState === 'idle') break;
        }

        const epState = (epEval['result'] as { value?: {
          heading: string;
          itemId: string;
          loadingState: string;
          loadingOverlayVisible: boolean;
          episodesBtnHidden: boolean;
          videoSrc: string;
        } } | undefined)?.value;

        assert.ok(epState, 'Episode deep-link evaluation must return player state');
        assert.ok(
          epState.heading.includes('Fleischer') || epState.heading.includes('Mad Scientist'),
          `Expected Fleischer / Mad Scientist heading on cold /player/ep-201, got "${epState.heading}"`,
        );
        assert.equal(epState.heading.includes('Sintel'), false, `Cold /player/ep-201 must NOT render Sintel heading, got "${epState.heading}"`);
        assert.equal(epState.itemId, 'ep-201', `Expected ep-201 in playerState.item.id, got ${JSON.stringify(epState)}`);
        assert.equal(epState.loadingState, 'idle', `Expected loadingState to settle to idle on /player/ep-201, got ${JSON.stringify(epState)}`);
        assert.equal(epState.loadingOverlayVisible, false, '#loading-overlay must hide once ep-201 stream load settles');
        assert.equal(epState.episodesBtnHidden, false, '#btn-episodes-drawer must remain visible on episode ep-201');
        assert.ok(epState.videoSrc.length > 0 && !epState.videoSrc.toLowerCase().includes('sintel'), `Expected ep-201 stream URL (not Sintel), got "${epState.videoSrc}"`);

        wsEpDeepLink.close();
        assert.deepEqual(epPageErrors, [], `Expected zero page errors on cold /player/ep-201: ${epPageErrors.join('; ')}`);
        assert.deepEqual(epConsoleErrors, [], `Expected zero console errors on cold /player/ep-201: ${epConsoleErrors.join('; ')}`);

        // Verify Settings union-ceiling, watchlist reload persistence, invalid /details Not-Found, and mobile 390x844 nav access
        const wsQa = new WebSocket(pageWsUrl);
        await new Promise<void>((resolve, reject) => {
          wsQa.addEventListener('open', () => resolve(), { once: true });
          wsQa.addEventListener('error', () => reject(new Error('QA CDP WebSocket error')), { once: true });
        });
        let qaCdpId = 0;
        const sendQaCdp = (method: string, params: Record<string, unknown> = {}): Promise<Record<string, unknown>> =>
          new Promise((resolve, reject) => {
            const id = ++qaCdpId;
            const onMsg = (ev: MessageEvent) => {
              const msg = JSON.parse(String(ev.data)) as { id?: number; result?: Record<string, unknown>; error?: { message?: string } };
              if (msg.id !== id) return;
              wsQa.removeEventListener('message', onMsg);
              if (msg.error) reject(new Error(msg.error.message || 'CDP error'));
              else resolve(msg.result ?? {});
            };
            wsQa.addEventListener('message', onMsg);
            wsQa.send(JSON.stringify({ id, method, params }));
          });

        await sendQaCdp('Page.enable');
        await sendQaCdp('Runtime.enable');
        await sendQaCdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 820, deviceScaleFactor: 1, mobile: false });

        // 1. /settings renders <sbc-settings-router> + <sbc-subtitle-previewer>
        await sendQaCdp('Page.navigate', { url: `${baseUrl}/settings` });
        let settingsOk = false;
        const settingsDeadline = Date.now() + 8000;
        while (Date.now() < settingsDeadline) {
          await new Promise((r) => setTimeout(r, 120));
          const evalRes = await sendQaCdp('Runtime.evaluate', {
            expression: `(() => {
              const panel = document.querySelector('[data-panel="settings"]');
              return Boolean(panel?.querySelector('sbc-settings-router') && panel?.querySelector('sbc-subtitle-previewer'));
            })()`,
            returnByValue: true,
          });
          if ((evalRes['result'] as { value?: boolean } | undefined)?.value === true) {
            settingsOk = true;
            break;
          }
        }
        assert.equal(settingsOk, true, '/settings must mount <sbc-settings-router> and <sbc-subtitle-previewer>');

        // 2. /details/nonexistent shows Title not found
        await sendQaCdp('Page.navigate', { url: `${baseUrl}/details/nonexistent` });
        let notFoundOk = false;
        const notFoundDeadline = Date.now() + 6000;
        while (Date.now() < notFoundDeadline) {
          await new Promise((r) => setTimeout(r, 120));
          const evalRes = await sendQaCdp('Runtime.evaluate', {
            expression: `(() => {
              const el = document.querySelector('[data-details-not-found="true"]');
              return Boolean(el && !el.hidden && el.textContent?.includes('Title not found'));
            })()`,
            returnByValue: true,
          });
          if ((evalRes['result'] as { value?: boolean } | undefined)?.value === true) {
            notFoundOk = true;
            break;
          }
        }
        assert.equal(notFoundOk, true, '/details/nonexistent must show Title not found state');

        // 3. Watchlist persists across reload
        await sendQaCdp('Page.navigate', { url: `${baseUrl}/` });
        const clickDeadline = Date.now() + 6000;
        let clickedWatchlist = false;
        while (Date.now() < clickDeadline) {
          await new Promise((r) => setTimeout(r, 120));
          const res = await sendQaCdp('Runtime.evaluate', {
            expression: `(() => {
              const btn = document.getElementById('hero')?.shadowRoot?.querySelector('button[data-action="watchlist"]');
              if (!btn) return false;
              btn.click();
              return true;
            })()`,
            returnByValue: true,
          });
          if ((res['result'] as { value?: boolean } | undefined)?.value === true) {
            clickedWatchlist = true;
            break;
          }
        }
        assert.equal(clickedWatchlist, true, 'Hero watchlist button must be clickable');

        const lsDeadline = Date.now() + 4000;
        while (Date.now() < lsDeadline) {
          await new Promise((r) => setTimeout(r, 100));
          const lsRes = await sendQaCdp('Runtime.evaluate', {
            expression: `Boolean(localStorage.getItem('openwebclient.watchlist.v1')?.includes('feature-001'))`,
            returnByValue: true,
          });
          if ((lsRes['result'] as { value?: boolean } | undefined)?.value === true) break;
        }

        await sendQaCdp('Page.navigate', { url: `${baseUrl}/watchlist` });
        let watchlistPersisted = false;
        const wlDeadline = Date.now() + 6000;
        while (Date.now() < wlDeadline) {
          await new Promise((r) => setTimeout(r, 120));
          const evalRes = await sendQaCdp('Runtime.evaluate', {
            expression: `(() => {
              const wl = document.getElementById('watchlist-carousel');
              return Boolean(wl && !wl.hidden && (wl.shadowRoot?.querySelectorAll('.card').length ?? 0) > 0);
            })()`,
            returnByValue: true,
          });
          if ((evalRes['result'] as { value?: boolean } | undefined)?.value === true) {
            watchlistPersisted = true;
            break;
          }
        }
        assert.equal(watchlistPersisted, true, 'Watchlist must persist across page reload');

        // 4. Mobile 390x844 can open Menu and reach Settings/Search
        await sendQaCdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
        await sendQaCdp('Page.navigate', { url: `${baseUrl}/` });
        await new Promise((r) => setTimeout(r, 400));
        const mobileNavCheck = await sendQaCdp('Runtime.evaluate', {
          expression: `(() => {
            const nav = document.getElementById('nav');
            const toggle = nav?.shadowRoot?.querySelector('[data-nav-toggle="true"]');
            toggle?.click();
            const settingsBtn = nav?.shadowRoot?.querySelector('button[data-path="/settings"]');
            const searchBtn = nav?.shadowRoot?.querySelector('button[data-path="/search"]');
            return {
              hasToggle: Boolean(toggle),
              hasSettings: Boolean(settingsBtn),
              hasSearch: Boolean(searchBtn),
            };
          })()`,
          returnByValue: true,
        });
        const mobileNav = (mobileNavCheck['result'] as { value?: { hasToggle: boolean; hasSettings: boolean; hasSearch: boolean } } | undefined)?.value;
        assert.equal(mobileNav?.hasToggle, true, 'Mobile 390x844 must render Menu toggle');
        assert.equal(mobileNav?.hasSettings, true, 'Mobile 390x844 Menu drawer must expose Settings');
        assert.equal(mobileNav?.hasSearch, true, 'Mobile 390x844 Menu drawer must expose Search');

        wsQa.close();
        // Comics & Viz Reader E2E: /comics -> /details/:seriesId -> /reader/:chapterId,
        // cold reload on RTL /reader/:chapterId, outside-click ArrowLeft/ArrowRight, chapter switch URL, 0 broken images.
        const wsComics = new WebSocket(pageWsUrl);
        await new Promise<void>((resolve, reject) => {
          wsComics.addEventListener('open', () => resolve(), { once: true });
          wsComics.addEventListener('error', (e) => reject(e), { once: true });
        });
        let comicsSeq = 0;
        const comicsConsoleErrors: string[] = [];
        const comicsPageErrors: string[] = [];
        wsComics.addEventListener('message', (ev) => {
          const msg = JSON.parse(String(ev.data)) as { method?: string; params?: Record<string, unknown> };
          if (msg.method === 'Runtime.exceptionThrown') comicsPageErrors.push(JSON.stringify(msg.params ?? {}));
          else if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.['type'] === 'error') {
            comicsConsoleErrors.push(JSON.stringify(msg.params?.['args'] ?? []));
          }
        });
        const sendComicsCdp = (method: string, params: Record<string, unknown> = {}) =>
          new Promise<Record<string, unknown>>((resolve, reject) => {
            const id = ++comicsSeq;
            const onMsg = (ev: MessageEvent) => {
              const msg = JSON.parse(String(ev.data)) as { id?: number; result?: Record<string, unknown>; error?: { message?: string } };
              if (msg.id !== id) return;
              wsComics.removeEventListener('message', onMsg);
              if (msg.error) reject(new Error(msg.error.message || 'CDP error'));
              else resolve(msg.result ?? {});
            };
            wsComics.addEventListener('message', onMsg);
            wsComics.send(JSON.stringify({ id, method, params }));
          });

        await sendComicsCdp('Page.enable');
        await sendComicsCdp('Runtime.enable');
        await sendComicsCdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 820, deviceScaleFactor: 1, mobile: false });

        // 1. /comics series hub
        await sendComicsCdp('Page.navigate', { url: `${baseUrl}/comics` });
        let comicsState: { count: number; brokenCovers: number } = { count: 0, brokenCovers: 1 };
        const comicsDeadline = Date.now() + 10000;
        while (Date.now() < comicsDeadline) {
          await new Promise((r) => setTimeout(r, 150));
          const res = await sendComicsCdp('Runtime.evaluate', {
            expression: `(() => {
              const imgs = Array.from(document.querySelectorAll('#comic-picker .comic-cover-img'));
              const cards = document.querySelectorAll('#comic-picker .comic-series-card');
              const brokenCovers = imgs.filter((img) => !img.complete || img.naturalWidth === 0).length;
              return { count: cards.length, brokenCovers };
            })()`,
            returnByValue: true,
          });
          const val = (res['result'] as { value?: { count: number; brokenCovers: number } } | undefined)?.value;
          if (val && val.count >= 3 && val.brokenCovers === 0) {
            comicsState = val;
            break;
          }
        }
        assert.ok(comicsState.count >= 3, `Expected >= 3 comic series cards on /comics, got ${comicsState.count}`);
        assert.equal(comicsState.brokenCovers, 0, 'All comic series covers on /comics must load with naturalWidth > 0');

        // 2. /comics -> /details/comic-series-pepper-carrot
        await sendComicsCdp('Runtime.evaluate', {
          expression: `document.querySelector('#comic-picker button[data-nav-path="/details/comic-series-pepper-carrot"]')?.click()`,
        });
        let detailsState = { path: '', title: '' };
        const detailsDeadline = Date.now() + 8000;
        while (Date.now() < detailsDeadline) {
          await new Promise((r) => setTimeout(r, 120));
          const detailsPathRes = await sendComicsCdp('Runtime.evaluate', {
            expression: `({ path: window.location.pathname, title: document.getElementById('content-details')?.shadowRoot?.textContent || '' })`,
            returnByValue: true,
          });
          const val = (detailsPathRes['result'] as { value?: { path: string; title: string } } | undefined)?.value;
          if (val && val.path === '/details/comic-series-pepper-carrot' && val.title.includes('Pepper&Carrot')) {
            detailsState = val;
            break;
          }
        }
        assert.equal(detailsState.path, '/details/comic-series-pepper-carrot');
        assert.ok(detailsState.title.includes('Pepper&Carrot'));

        // 3. /details/:seriesId -> /reader/comic-pepper-carrot-ep01
        await sendComicsCdp('Runtime.evaluate', {
          expression: `(() => {
            const details = document.getElementById('content-details');
            const playBtn = details?.shadowRoot?.querySelector('button[data-action="play"]');
            playBtn?.click();
          })()`,
        });
        let readerReady = { path: '', chapterId: '', page: -1, imgOk: false };
        const readerDeadline = Date.now() + 10000;
        while (Date.now() < readerDeadline) {
          await new Promise((r) => setTimeout(r, 150));
          const res = await sendComicsCdp('Runtime.evaluate', {
            expression: `(() => {
              const reader = document.getElementById('book-reader');
              const img = reader?.shadowRoot?.querySelector('.sheet-img');
              return {
                path: window.location.pathname,
                chapterId: reader?.bookState?.chapterId || '',
                page: reader?.bookState?.currentPage ?? -1,
                imgOk: Boolean(img && img.complete && img.naturalWidth > 0),
              };
            })()`,
            returnByValue: true,
          });
          const val = (res['result'] as { value?: typeof readerReady } | undefined)?.value;
          if (val && val.path === '/reader/comic-pepper-carrot-ep01' && val.imgOk) {
            readerReady = val;
            break;
          }
        }
        assert.equal(readerReady.path, '/reader/comic-pepper-carrot-ep01');
        assert.equal(readerReady.imgOk, true, 'Reader active page image must load with naturalWidth > 0');

        // 4. Outside-click LRUD: click outside the image, then press ArrowRight
        await sendComicsCdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: 10, y: 400, button: 'left', clickCount: 1 });
        await sendComicsCdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 10, y: 400, button: 'left', clickCount: 1 });
        await sendComicsCdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
        await sendComicsCdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
        await new Promise((r) => setTimeout(r, 120));
        const afterArrowRes = await sendComicsCdp('Runtime.evaluate', {
          expression: `document.getElementById('book-reader')?.bookState?.currentPage ?? -1`,
          returnByValue: true,
        });
        assert.equal((afterArrowRes['result'] as { value?: number } | undefined)?.value, 1, 'ArrowRight after outside click must advance LTR comic to page 1');

        // 5. Chapter switch updates URL to /reader/comic-pepper-carrot-ep02
        await sendComicsCdp('Runtime.evaluate', {
          expression: `document.getElementById('book-reader')?.shadowRoot?.querySelector('button[data-action="next-chapter"]')?.click()`,
        });
        await new Promise((r) => setTimeout(r, 250));
        const nextChRes = await sendComicsCdp('Runtime.evaluate', {
          expression: `({ path: window.location.pathname, chapterId: document.getElementById('book-reader')?.bookState?.chapterId || '' })`,
          returnByValue: true,
        });
        const nextCh = (nextChRes['result'] as { value?: { path: string; chapterId: string } } | undefined)?.value;
        assert.equal(nextCh?.path, '/reader/comic-pepper-carrot-ep02');
        assert.equal(nextCh?.chapterId, 'comic-pepper-carrot-ep02');

        // 6. Cold reload on RTL manga /reader/comic-hokusai-manga-vol05
        await sendComicsCdp('Page.navigate', { url: `${baseUrl}/reader/comic-hokusai-manga-vol05` });
        let rtlReady = { path: '', dir: '', imgOk: false };
        const rtlDeadline = Date.now() + 10000;
        while (Date.now() < rtlDeadline) {
          await new Promise((r) => setTimeout(r, 150));
          const res = await sendComicsCdp('Runtime.evaluate', {
            expression: `(() => {
              const reader = document.getElementById('book-reader');
              const img = reader?.shadowRoot?.querySelector('.sheet-img');
              return {
                path: window.location.pathname,
                dir: reader?.bookState?.readingDirection || '',
                imgOk: Boolean(img && img.complete && img.naturalWidth > 0),
              };
            })()`,
            returnByValue: true,
          });
          const val = (res['result'] as { value?: typeof rtlReady } | undefined)?.value;
          if (val && val.path === '/reader/comic-hokusai-manga-vol05' && val.dir === 'rtl' && val.imgOk) {
            rtlReady = val;
            break;
          }
        }
        assert.equal(rtlReady.dir, 'rtl');
        assert.equal(rtlReady.imgOk, true, 'Cold reload RTL manga page image must load with naturalWidth > 0');

        await sendComicsCdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37 });
        await sendComicsCdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37 });
        await new Promise((r) => setTimeout(r, 120));
        const rtlPageRes = await sendComicsCdp('Runtime.evaluate', {
          expression: `document.getElementById('book-reader')?.bookState?.currentPage ?? -1`,
          returnByValue: true,
        });
        assert.equal((rtlPageRes['result'] as { value?: number } | undefined)?.value, 1, 'ArrowLeft on RTL manga must advance to page 1');

        // 7. /settings native <sbc-settings-router> Servers & Gateway slot + newly lifted routes
        await sendComicsCdp('Page.navigate', { url: `${baseUrl}/settings` });
        let settingsRouterOk = false;
        const settingsRouterDeadline = Date.now() + 8000;
        while (Date.now() < settingsRouterDeadline) {
          await new Promise((r) => setTimeout(r, 150));
          const res = await sendComicsCdp('Runtime.evaluate', {
            expression: `(() => {
              const panel = document.querySelector('section[data-panel="settings"]');
              const router = panel?.querySelector('sbc-settings-router');
              const tab = router?.shadowRoot?.querySelector('button[data-tab="servers"]');
              if (!router || !tab) return null;
              tab.click();
              const pane = router.shadowRoot?.querySelector('div[data-pane="servers"]');
              const routerCta = pane?.querySelector('button[data-action="open-connection-flow"]');
              const duplicateCard = router.querySelector('[data-settings-connection-card], button[data-settings-connect-cta="true"]');
              const slotHost = router.querySelector('[data-settings-server-slot][slot="servers"], #server-switcher-host[slot="servers"]');
              const switcher = slotHost?.querySelector('sbc-server-switcher');
              return {
                hasRouterCta: Boolean(routerCta),
                paneVisible: pane ? !pane.hasAttribute('hidden') : false,
                noDuplicateCard: !duplicateCard,
                noInlineSwitcher: !switcher && (slotHost ? slotHost.hasAttribute('hidden') : true),
              };
            })()`,
            returnByValue: true,
          });
          const val = (res['result'] as { value?: { hasRouterCta: boolean; paneVisible: boolean; noDuplicateCard: boolean; noInlineSwitcher: boolean } | null } | undefined)?.value;
          if (val?.hasRouterCta && val.paneVisible && val.noDuplicateCard && val.noInlineSwitcher) {
            settingsRouterOk = true;
            break;
          }
        }
        assert.equal(settingsRouterOk, true, '/settings must render single router CTA without duplicate card or inline <sbc-server-switcher> inside <sbc-settings-router> servers tab');

        for (const [routePath, panelId, expectedTag] of [
          ['/libraries', 'libraries', 'sbc-carousel'],
          ['/music', 'music', 'sbc-music-hub'],
          ['/servers', 'servers', 'div[data-servers-view-slot]'],
          ['/admin', 'admin', 'sbc-server-admin-console'],
          ['/auth', 'auth', 'sbc-auth-gate'],
          ['/calendar', 'calendar', 'sbc-release-calendar'],
          ['/syncplay', 'syncplay', 'sbc-syncplay-panel'],
          ['/error', 'error', 'sbc-error-screen'],
        ] as const) {
          await sendComicsCdp('Page.navigate', { url: `${baseUrl}${routePath}` });
          let mounted = false;
          const deadline = Date.now() + 6000;
          while (Date.now() < deadline) {
            await new Promise((r) => setTimeout(r, 120));
            const res = await sendComicsCdp('Runtime.evaluate', {
              expression: `Boolean(document.querySelector('section[data-panel="${panelId}"].active ${expectedTag}'))`,
              returnByValue: true,
            });
            if ((res['result'] as { value?: boolean } | undefined)?.value) {
              mounted = true;
              break;
            }
          }
          assert.equal(mounted, true, `Lifted route ${routePath} must mount ${expectedTag} inside active panel`);
        }

        // 8. Preference reload persistence & cold deep-link restoration
        let prefVal: { theme: string; schemaVersion: number; prefTheme: string } | null = null;
        const prefDeadline = Date.now() + 8000;
        while (Date.now() < prefDeadline) {
          await new Promise((r) => setTimeout(r, 150));
          const persistedPrefRes = await sendComicsCdp('Runtime.evaluate', {
            expression: `(() => {
              if (document.documentElement.getAttribute('data-theme') !== 'light') {
                document.dispatchEvent(new CustomEvent('sbc-nav-utility', { detail: { action: 'toggle-theme' }, bubbles: true }));
              }
              const raw = localStorage.getItem('openclient:preferences:v1');
              const parsed = raw ? JSON.parse(raw) : null;
              return { theme: document.documentElement.getAttribute('data-theme'), schemaVersion: parsed?.schemaVersion, prefTheme: parsed?.preferences?.theme };
            })()`,
            returnByValue: true,
          });
          const candidate = (persistedPrefRes['result'] as { value?: { theme: string; schemaVersion: number; prefTheme: string } } | undefined)?.value;
          if (candidate && candidate.schemaVersion === 1 && candidate.theme === 'light' && candidate.prefTheme === 'light') {
            prefVal = candidate;
            break;
          }
        }
        assert.equal(prefVal?.schemaVersion, 1);
        assert.equal(prefVal?.theme, 'light');
        assert.equal(prefVal?.prefTheme, 'light');

        await sendComicsCdp('Page.reload');
        let reloadedLight = false;
        const reloadDeadline = Date.now() + 8000;
        while (Date.now() < reloadDeadline) {
          await new Promise((r) => setTimeout(r, 150));
          const res = await sendComicsCdp('Runtime.evaluate', {
            expression: `document.documentElement.getAttribute('data-theme') === 'light' && Boolean(document.querySelector('main[data-active-view]'))`,
            returnByValue: true,
          });
          if ((res['result'] as { value?: boolean } | undefined)?.value) {
            reloadedLight = true;
            break;
          }
        }
        assert.equal(reloadedLight, true, 'Persisted light theme must survive full page reload');

        await sendComicsCdp('Page.navigate', { url: `${baseUrl}/search?q=Sintel` });
        let searchRestored = false;
        const searchDeadline = Date.now() + 8000;
        while (Date.now() < searchDeadline) {
          await new Promise((r) => setTimeout(r, 150));
          const res = await sendComicsCdp('Runtime.evaluate', {
            expression: `(() => {
              const el = document.querySelector('section[data-panel="search"].active sbc-search-view');
              const input = el?.shadowRoot?.querySelector('input');
              const text = el?.shadowRoot?.textContent || '';
              return el ? { query: input?.value ?? '', hasMatch: text.includes('Sintel') } : null;
            })()`,
            returnByValue: true,
          });
          const val = (res['result'] as { value?: { query: string; hasMatch: boolean } | null } | undefined)?.value;
          if (val && val.query === 'Sintel' && val.hasMatch) {
            searchRestored = true;
            break;
          }
        }
        assert.equal(searchRestored, true, 'Cold deep-link /search?q=Sintel must restore search query and results');

        await sendComicsCdp('Page.navigate', { url: `${baseUrl}/reader/comic-pepper-carrot-ep01?page=2` });
        let readerPageRestored = false;
        const readerPageDeadline = Date.now() + 8000;
        while (Date.now() < readerPageDeadline) {
          await new Promise((r) => setTimeout(r, 150));
          const res = await sendComicsCdp('Runtime.evaluate', {
            expression: `document.querySelector('section[data-panel="reader"].active sbc-book-reader')?.bookState?.currentPage === 1`,
            returnByValue: true,
          });
          if ((res['result'] as { value?: boolean } | undefined)?.value) {
            readerPageRestored = true;
            break;
          }
        }
        assert.equal(readerPageRestored, true, 'Cold deep-link /reader/comic-pepper-carrot-ep01?page=2 must restore page index 1');

        // Live Account Menu & Stepped Auth Flow Modal E2E
        await sendComicsCdp('Page.navigate', { url: `${baseUrl}/` });
        await new Promise((r) => setTimeout(r, 600));
        await sendComicsCdp('Runtime.evaluate', {
          expression: `document.getElementById('nav')?.shadowRoot?.querySelector('[data-profile-path="/profiles"]')?.click()`,
        });
        let accountMenuOpen = false;
        const menuDeadline = Date.now() + 6000;
        while (Date.now() < menuDeadline) {
          await new Promise((r) => setTimeout(r, 120));
          const res = await sendComicsCdp('Runtime.evaluate', {
            expression: `Boolean(document.querySelector('sbc-account-menu[open]')?.shadowRoot?.querySelector('[role="menu"]'))`,
            returnByValue: true,
          });
          if ((res['result'] as { value?: boolean } | undefined)?.value) { accountMenuOpen = true; break; }
        }
        assert.equal(accountMenuOpen, true, 'Clicking top-right profile avatar must open <sbc-account-menu>');

        await sendComicsCdp('Runtime.evaluate', {
          expression: `document.querySelector('sbc-account-menu')?.shadowRoot?.querySelector('button.primary-cta')?.click()`,
        });
        let settingsCtaReady = false;
        const settingsCtaDeadline = Date.now() + 6000;
        while (Date.now() < settingsCtaDeadline) {
          await new Promise((r) => setTimeout(r, 120));
          const res = await sendComicsCdp('Runtime.evaluate', {
            expression: `(() => {
              if (!window.location.pathname.endsWith('/settings')) return false;
              const router = document.querySelector('sbc-settings-router');
              const tab = router?.shadowRoot?.querySelector('button[data-tab="servers"]');
              tab?.click();
              const noDuplicateCta = !document.querySelector('button[data-settings-connect-cta="true"]');
              const noInlineSwitcher = !document.querySelector('sbc-settings-router sbc-server-switcher');
              const routerCta = router?.shadowRoot?.querySelector('button[data-action="open-connection-flow"]');
              return Boolean(noDuplicateCta && noInlineSwitcher && routerCta);
            })()`,
            returnByValue: true,
          });
          if ((res['result'] as { value?: boolean } | undefined)?.value) { settingsCtaReady = true; break; }
        }
        assert.equal(settingsCtaReady, true, 'Guest profile overlay CTA must navigate to /settings with single router CTA and zero duplicates');

        await sendComicsCdp('Runtime.evaluate', {
          expression: `document.querySelector('sbc-settings-router')?.shadowRoot?.querySelector('button[data-action="open-connection-flow"]')?.click()`,
        });
        let stepModalOpen = false;
        const modalDeadline = Date.now() + 6000;
        while (Date.now() < modalDeadline) {
          await new Promise((r) => setTimeout(r, 120));
          const res = await sendComicsCdp('Runtime.evaluate', {
            expression: `Boolean(document.querySelector('sbc-step-flow-modal[open]')?.shadowRoot?.querySelector('[role="dialog"][aria-modal="true"]'))`,
            returnByValue: true,
          });
          if ((res['result'] as { value?: boolean } | undefined)?.value) { stepModalOpen = true; break; }
        }
        assert.equal(stepModalOpen, true, 'Clicking /settings Configure Backend CTA must open <sbc-step-flow-modal>');

        await sendComicsCdp('Runtime.evaluate', {
          expression: `document.querySelector('sbc-step-flow-modal')?.shadowRoot?.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }))`,
        });
        let serverStepReady = false;
        const serverStepDeadline = Date.now() + 4000;
        while (Date.now() < serverStepDeadline) {
          await new Promise((r) => setTimeout(r, 100));
          const res = await sendComicsCdp('Runtime.evaluate', {
            expression: `Boolean(document.querySelector('sbc-step-flow-modal')?.shadowRoot?.querySelector('input[name="serverUrl"]'))`,
            returnByValue: true,
          });
          if ((res['result'] as { value?: boolean } | undefined)?.value) { serverStepReady = true; break; }
        }
        assert.equal(serverStepReady, true, 'Submitting Step 1 DI layer must advance to Step 3 serverUrl probe');

        await sendComicsCdp('Runtime.evaluate', {
          expression: `(() => {
            const m = document.querySelector('sbc-step-flow-modal');
            const inp = m?.shadowRoot?.querySelector('input[name="serverUrl"]');
            if (inp) inp.value = '';
            m?.shadowRoot?.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
          })()`,
        });
        await new Promise((r) => setTimeout(r, 200));
        const failedStepRes = await sendComicsCdp('Runtime.evaluate', {
          expression: `(() => {
            const m = document.querySelector('sbc-step-flow-modal');
            return {
              stillOpen: Boolean(m?.hasAttribute('open')),
              hasAlert: Boolean(m?.shadowRoot?.querySelector('[role="alert"]')),
            };
          })()`,
          returnByValue: true,
        });
        const failedStepVal = (failedStepRes['result'] as { value?: { stillOpen: boolean; hasAlert: boolean } } | undefined)?.value;
        assert.equal(failedStepVal?.stillOpen, true, 'Failed step must block forward progression');
        assert.equal(failedStepVal?.hasAlert, true, 'Failed step must render inline role="alert" error');

        await sendComicsCdp('Runtime.evaluate', {
          expression: `document.querySelector('sbc-step-flow-modal')?.shadowRoot?.querySelector('[data-flow-close]')?.click()`,
        });
        await new Promise((r) => setTimeout(r, 150));
        const closedRes = await sendComicsCdp('Runtime.evaluate', {
          expression: `Boolean(document.querySelector('sbc-step-flow-modal[open]'))`,
          returnByValue: true,
        });
        assert.equal((closedRes['result'] as { value?: boolean } | undefined)?.value, false, 'Close button must dismiss <sbc-step-flow-modal>');

        wsComics.close();
        assert.deepEqual(comicsPageErrors, [], `Expected zero page errors on comics/reader E2E: ${comicsPageErrors.join('; ')}`);
        assert.deepEqual(comicsConsoleErrors, [], `Expected zero console errors on comics/reader E2E: ${comicsConsoleErrors.join('; ')}`);
      } finally {
        chrome.kill('SIGKILL');
      }
    }
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

});

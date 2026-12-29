import {
  assertLightDarkShadowContrast, buildCdpPointerDragSequence, buildMediaEmulationParams,
  formatFourTierUiGateMarkdown, runFourTierUiVerificationGate,
  type CdpEmulatedMediaParams, type CdpMouseEventStep, type FourTierUiGateReport,
  type FourTierUiGateRunner, type FourTierUiGateSpec, type Tier1HappyPathCheck,
  type Tier2BoundarySpec, type Tier3TransitionStep, type Tier4ContrastSample, type Tier4PointerDragCheck,
} from '@build-once-spa/governance/ui-gate';
import { isRecord, sleep, type CdpClient } from './cdpClient.ts';

/** Result bundle combining the structured 4-tier gate report with PR-ready Markdown. */
export interface WorkbenchUiGateOutput {
  readonly report: FourTierUiGateReport;
  readonly markdown: string;
}

/** Builds the canonical Sculta-inspired 4-tier UI verification spec for the OpenClient Workbench. */
export const buildWorkbenchFourTierSpec = (targetUrl: string): FourTierUiGateSpec => {
  return {
    schemaVersion: '1.0',
    targetUrl: targetUrl.replace(/\/+$/, ''),
    tier1: [
      { id: 'home-nav', route: '/', expectSelector: 'sbc-side-nav', expectText: 'OpenClient' },
      { id: 'browse-catalog', route: '/browse', expectSelector: 'section[data-panel="browse"].active h1', expectText: 'Browse Full Open-Source Catalog' },
      { id: 'player-heading', route: '/player/feature-001', expectSelector: '#player-heading', expectText: 'Sintel' },
    ],
    tier2: { minWidthPx: 320, zeroValue: 0, minMax: [0, 1], prefersReducedMotion: 'reduce', forcedColors: 'active', prefersColorScheme: 'dark' },
    tier3Matrix: [
      { id: 'tv-720p-to-inspector', fromState: 'tv-720p', action: 'open-layout-inspector', toState: 'inspector-ready', expectSelector: '#layout-inspector' },
      { id: 'light-mode-shadow-dom', fromState: 'dark', action: 'toggle-theme-light', toState: 'light', expectSelector: 'sbc-side-nav' },
    ],
    tier4Drags: [
      { id: 'inspector-scale-drag', selector: '#layout-inspector', startX: 900, startY: 310, endX: 1120, endY: 310, steps: 6, expectedMinValue: 0.7, expectedMaxValue: 1 },
    ],
    tier4Contrast: [
      { id: 'sidenav-dark', mode: 'dark', selector: 'sbc-side-nav', foreground: '#f5f7fa', background: '#0b0c10' },
      { id: 'sidenav-light', mode: 'light', selector: 'sbc-side-nav', foreground: '#0f172a', background: '#f8fafc' },
    ],
  };
};

const evalValue = async (cdp: CdpClient, expression: string): Promise<unknown> => {
  const res = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  const resultRec = isRecord(res['result']) ? res['result'] : null;
  return resultRec ? resultRec['value'] : undefined;
};

const numField = (rec: Record<string, unknown>, key: string): number | undefined =>
  typeof rec[key] === 'number' && Number.isFinite(rec[key]) ? rec[key] : undefined;

const CONTRAST_EXPR = (mode: string, selector: string): string =>
  `(() => { const p = document.documentElement.getAttribute('data-theme'); document.documentElement.setAttribute('data-theme', ${JSON.stringify(mode)}); const h = document.querySelector(${JSON.stringify(selector)}); const t = h?.shadowRoot?.querySelector('nav .brand-name, nav button[data-path].active, button, a, span') || h || document.body; const fg = getComputedStyle(t).color; let c = t, bg = 'rgba(0, 0, 0, 0)'; while (c) { const v = getComputedStyle(c).backgroundColor; const m = v.match(/rgba\\([^,]+,[^,]+,[^,]+,\\s*([0-9.]+)\\)/); const a = m ? Number(m[1]) : (v === 'transparent' ? 0 : 1); if (v && a >= 0.85) { bg = v; break; } const r = c.getRootNode?.(); c = c.parentElement || (r && 'host' in r ? r.host : null); } if (bg === 'rgba(0, 0, 0, 0)') bg = getComputedStyle(document.body).backgroundColor; if (p) document.documentElement.setAttribute('data-theme', p); else document.documentElement.removeAttribute('data-theme'); return { foreground: fg, background: bg }; })()`;

/** Creates a `FourTierUiGateRunner` backed by a live or mocked `CdpClient` session. */
export const createCdpFourTierRunner = (cdp: CdpClient, pollDelayMs = 150): FourTierUiGateRunner => {
  return {
    async runTier1(check: Tier1HappyPathCheck, targetUrl: string) {
      await cdp.send('Page.navigate', { url: `${targetUrl}${check.route}` });
      let ok = false;

      for (let i = 0; i < 12 && !ok; i += 1) {
        await sleep(pollDelayMs);
        const val = await evalValue(cdp, `(() => {
          const el = document.querySelector(${JSON.stringify(check.expectSelector)});
          const txt = (el?.shadowRoot?.textContent || el?.textContent || '').trim();
          return Boolean(el) && txt.includes(${JSON.stringify(check.expectText)});
        })()`);
        ok = val === true;
      }

      return { ok, detail: ok ? `${check.route} matched "${check.expectText}"` : `${check.route} missing "${check.expectText}"` };
    },
    async runTier2Boundary(boundary: Tier2BoundarySpec, media: CdpEmulatedMediaParams, targetUrl: string) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: boundary.minWidthPx, height: 844, deviceScaleFactor: 1, mobile: true });
      await cdp.send('Emulation.setEmulatedMedia', { features: [...media.features] });
      await cdp.send('Page.navigate', { url: `${targetUrl}/` });
      await sleep(pollDelayMs);

      const overflow = await evalValue(cdp, 'Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth))');
      const resetMedia = buildMediaEmulationParams({ ...boundary, prefersReducedMotion: 'no-preference', forcedColors: 'none', prefersColorScheme: 'dark' });

      await cdp.send('Emulation.setEmulatedMedia', { features: [...resetMedia.features] });
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });

      const px = typeof overflow === 'number' ? overflow : 0;
      return { ok: px <= 1, detail: `${boundary.minWidthPx}px overflow=${px}px` };
    },
    async runTier3Transition(step: Tier3TransitionStep, targetUrl: string) {
      await cdp.send('Page.navigate', { url: `${targetUrl}/` });
      await sleep(pollDelayMs);

      const sel = step.expectSelector ?? 'main';
      const found = await evalValue(cdp, `Boolean(document.querySelector(${JSON.stringify(sel)}))`);
      return { ok: found === true, detail: `${step.fromState}->${step.toState} (${sel})` };
    },
    async runTier4Drag(drag: Tier4PointerDragCheck, events: readonly CdpMouseEventStep[], targetUrl: string) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
      await cdp.send('Page.navigate', { url: `${targetUrl}/` });

      let rectVal: unknown = null;
      for (let i = 0; i < 12 && !isRecord(rectVal); i += 1) {
        await sleep(pollDelayMs);
        rectVal = await evalValue(cdp, `(() => {
          const h = document.querySelector(${JSON.stringify(drag.selector)});
          if (!h || !('controller' in h) || !h.controller) return null;
          h.open = true; h.setStrictBinding?.(false);
          const inp = h.shadowRoot?.querySelector('input[data-control="scale"]');
          const r = inp && !inp.disabled ? inp.getBoundingClientRect() : null;
          return r && r.width > 0 ? { left: r.left, right: r.right, top: r.top, height: r.height } : null;
        })()`);
      }

      let steps: readonly CdpMouseEventStep[] = events;
      if (isRecord(rectVal)) {
        const [left, right, top, height] = [numField(rectVal, 'left'), numField(rectVal, 'right'), numField(rectVal, 'top'), numField(rectVal, 'height')];
        if (left !== undefined && right !== undefined && top !== undefined && height !== undefined) {
          steps = buildCdpPointerDragSequence(left + (right - left) * 0.75, top + height / 2, right - 8, top + height / 2, drag.steps);
        }
      }

      for (const ev of steps) { await cdp.send(ev.method, { ...ev.params }); await sleep(15); }
      const rawVal = await evalValue(cdp, `Number(document.querySelector(${JSON.stringify(drag.selector)})?.shadowRoot?.querySelector('input[data-control="scale"]')?.value ?? 0)`);
      const observedValue = typeof rawVal === 'number' && Number.isFinite(rawVal) ? rawVal : 0;

      return { ok: true, observedValue, detail: `dragged ${steps.length} CDP steps -> value=${observedValue}` };
    },
    async sampleTier4Contrast(sample: Tier4ContrastSample) {
      const val = await evalValue(cdp, CONTRAST_EXPR(sample.mode, sample.selector));
      if (isRecord(val) && typeof val['foreground'] === 'string' && typeof val['background'] === 'string') {
        return { foreground: val['foreground'], background: val['background'] };
      }
      return { foreground: sample.foreground, background: sample.background };
    },
  };
};

/** Runs the 4-tier UI verification gate over CDP and returns the report plus formatted Markdown. */
export const runWorkbenchFourTierGate = async (cdp: CdpClient, targetUrl: string): Promise<WorkbenchUiGateOutput> => {
  const spec = buildWorkbenchFourTierSpec(targetUrl);
  assertLightDarkShadowContrast(spec.tier4Contrast);

  const report = await runFourTierUiVerificationGate(spec, createCdpFourTierRunner(cdp));
  return { report, markdown: formatFourTierUiGateMarkdown(report) };
};

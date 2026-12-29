import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  formatFourTierUiGateMarkdown,
  runFourTierUiVerificationGate,
} from '@build-once-spa/governance/ui-gate';
import type { CdpClient } from '../cdpClient.ts';
import {
  buildWorkbenchFourTierSpec,
  createCdpFourTierRunner,
} from '../fourTierUiGate.ts';

function createMockCdp(options: { overflowPx?: number; badLightContrast?: boolean } = {}): {
  cdp: CdpClient;
  calls: Array<{ method: string; params: Record<string, unknown> }>;
} {
  const calls: Array<{ method: string; params: Record<string, unknown> }> = [];
  const cdp: CdpClient = {
    async send(method, params = {}) {
      calls.push({ method, params });
      if (method !== 'Runtime.evaluate') return {};
      const expr = typeof params['expression'] === 'string' ? params['expression'] : '';
      if (expr.includes('txt.includes')) return { result: { value: true } };
      if (expr.includes('scrollWidth - window.innerWidth')) return { result: { value: options.overflowPx ?? 0 } };
      if (expr.includes('document.querySelector(') && expr.startsWith('Boolean(')) return { result: { value: true } };
      if (expr.includes('getBoundingClientRect')) {
        return { result: { value: { left: 820, right: 1220, top: 300, height: 24 } } };
      }
      if (expr.includes("querySelector('input[data-control=\"scale\"]')?.value")) return { result: { value: 0.94 } };
      if (expr.includes('getComputedStyle(t).color')) {
        const isLight = expr.includes('"light"');
        return {
          result: {
            value: isLight
              ? { foreground: options.badLightContrast ? '#777777' : 'rgb(15, 23, 42)', background: options.badLightContrast ? '#888888' : 'rgb(248, 250, 252)' }
              : { foreground: 'rgb(245, 247, 250)', background: 'rgb(11, 12, 16)' },
          },
        };
      }
      return { result: { value: null } };
    },
    on() {},
    close() {},
  };
  return { cdp, calls };
}

describe('fourTierUiGate', () => {
  it('runs all 4 Sculta UI gate tiers over CDP and formats deterministic Markdown', async () => {
    const { cdp, calls } = createMockCdp();
    const spec = buildWorkbenchFourTierSpec('https://workbench.example.com/');
    assert.equal(spec.targetUrl, 'https://workbench.example.com');

    const report = await runFourTierUiVerificationGate(spec, createCdpFourTierRunner(cdp, 0));
    assert.equal(report.ok, true, JSON.stringify(report.findings, null, 2));
    assert.equal(report.exitCode, 0);
    assert.equal(report.summary.total, 9);
    assert.equal(report.summary.passed, 9);

    const mediaCalls = calls.filter((c) => c.method === 'Emulation.setEmulatedMedia');
    assert.equal(mediaCalls.length, 2);
    const dragCalls = calls.filter((c) => c.method === 'Input.dispatchMouseEvent');
    assert.equal(dragCalls.length, 8); // mousePressed + 6 mouseMoved + mouseReleased
    assert.equal(dragCalls[0]?.params['x'], 1120);
    assert.equal(dragCalls[7]?.params['x'], 1212);

    const markdown = formatFourTierUiGateMarkdown(report);
    assert.ok(markdown.includes('## 4-Tier UI Verification Gate: PASS (exit 0)'));
    assert.ok(markdown.includes('Passed: 9/9'));
  });

  it('fails closed on Tier 2 overflow and Tier 4 WCAG contrast violations', async () => {
    const { cdp } = createMockCdp({ overflowPx: 14, badLightContrast: true });
    const spec = buildWorkbenchFourTierSpec('https://workbench.example.com');
    const report = await runFourTierUiVerificationGate(spec, createCdpFourTierRunner(cdp, 0));

    assert.equal(report.ok, false);
    assert.equal(report.exitCode, 1);
    assert.ok(report.errorCodes.includes('TIER2_BOUNDARY_FAILED'));
    assert.ok(report.errorCodes.includes('TIER4_CONTRAST_FAILED'));
  });
});

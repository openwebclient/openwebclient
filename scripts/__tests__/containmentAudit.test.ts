import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { CdpClient } from '../cdpClient.ts';
import { AUDIT_VIEWPORTS, runContainmentAudit } from '../containmentAudit.ts';

describe('containmentAudit', () => {
  it('audits all canonical viewports via CdpClient and parses violations', async () => {
    const calls: Array<{ method: string; width?: unknown }> = [];
    const mockCdp: CdpClient = {
      async send(method, params = {}) {
        calls.push({ method, width: params['width'] });
        if (method === 'Runtime.evaluate') {
          return {
            result: {
              value: {
                layoutMode: 'desktop-standard',
                navChrome: 'sidebar',
                sideNavLayout: 'sidebar',
                pageOverflowPx: 0,
                violations: [{ kind: 'html-overflow', selector: 'button', detail: '100>90' }],
              },
            },
          };
        }
        return {};
      },
      on() {},
      close() {},
    };

    const reports = await runContainmentAudit(mockCdp);
    assert.equal(reports.length, AUDIT_VIEWPORTS.length);
    assert.equal(reports[0]?.viewport, 'desktop-1280');
    assert.equal(reports[0]?.violations[0]?.kind, 'html-overflow');
    assert.equal(calls.filter((c) => c.method === 'Emulation.setDeviceMetricsOverride').length, AUDIT_VIEWPORTS.length);
  });

  it('throws when Runtime.evaluate returns an empty snapshot', async () => {
    const emptyCdp: CdpClient = {
      async send() { return {}; },
      on() {},
      close() {},
    };
    await assert.rejects(() => runContainmentAudit(emptyCdp), /empty snapshot/);
  });
});

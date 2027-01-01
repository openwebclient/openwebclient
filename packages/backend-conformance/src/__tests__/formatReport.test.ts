import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatConformanceReport } from '../formatReport.ts';
import type { ConformanceRunReport } from '../runConformance.ts';

describe('formatConformanceReport', () => {
  it('formats a passing report with capability matrix summary', () => {
    const report: ConformanceRunReport = {
      ok: true,
      mode: 'mock',
      skipped: false,
      providerId: 'custom-ott',
      passed: 2,
      failed: 0,
      checks: [
        { name: 'contract-domains', passed: true, detail: 'Verified 10 required domains on "custom-ott"' },
        { name: 'capability-flags', passed: true, detail: 'Validated 2 boolean capability flags' },
      ],
    };

    const output = formatConformanceReport(report, {
      capabilities: { search: true, liveTv: false },
    });

    assert.match(output, /^\[PASS\] @openwebclient\/backend-conformance \| provider=custom-ott \| mode=mock \| 2\/2 passed/);
    assert.match(output, /\[PASS\] contract-domains — Verified 10 required domains/);
    assert.match(output, /Capabilities \(2\): search=on, liveTv=off/);
  });

  it('formats skipped and failing reports clearly', () => {
    const skipped: ConformanceRunReport = {
      ok: true,
      mode: 'live',
      skipped: true,
      reason: 'LIVE_PROVIDERS=1 gate is not enabled',
      providerId: '',
      passed: 0,
      failed: 0,
      checks: [],
    };
    assert.match(formatConformanceReport(skipped), /\[SKIP\] @openwebclient\/backend-conformance.*\[SKIP\] LIVE_PROVIDERS=1/s);

    const failed: ConformanceRunReport = {
      ok: false,
      mode: 'mock',
      skipped: false,
      providerId: 'broken-adapter',
      passed: 0,
      failed: 1,
      checks: [{ name: 'auth-session', passed: false, detail: 'auth.getSession is missing' }],
    };
    const failedOutput = formatConformanceReport(failed);
    assert.match(failedOutput, /\[FAIL\] @openwebclient\/backend-conformance \| provider=broken-adapter/);
    assert.match(failedOutput, /\[FAIL\] auth-session — auth\.getSession is missing/);
  });
});

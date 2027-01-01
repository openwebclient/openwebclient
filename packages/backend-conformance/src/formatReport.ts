import type { ConformanceRunReport } from './runConformance.ts';

/** Options for formatting a `ConformanceRunReport` into a human-readable summary. */
export interface FormatConformanceReportOptions {
  readonly capabilities?: Readonly<Record<string, boolean>>;
}

/** Formats a `ConformanceRunReport` (and optional capability flags) into a deterministic pass/fail report. */
export const formatConformanceReport = (
  report: ConformanceRunReport,
  options: FormatConformanceReportOptions = {},
): string => {
  const status = report.skipped ? 'SKIP' : report.ok ? 'PASS' : 'FAIL';
  const provider = report.providerId || 'uninitialized';
  const total = report.passed + report.failed;
  const lines: string[] = [
    `[${status}] @openwebclient/backend-conformance | provider=${provider} | mode=${report.mode} | ${report.passed}/${total} passed`,
  ];

  if (report.skipped) {
    lines.push(`  [SKIP] ${report.reason ?? 'Execution skipped'}`);
    return lines.join('\n');
  }

  for (const check of report.checks) {
    const tag = check.passed ? 'PASS' : 'FAIL';
    lines.push(`  [${tag}] ${check.name} — ${check.detail}`);
  }

  if (options.capabilities) {
    const capEntries = Object.entries(options.capabilities);
    if (capEntries.length > 0) {
      const formatted = capEntries
        .map(([key, enabled]) => `${key}=${enabled ? 'on' : 'off'}`)
        .join(', ');
      lines.push(`  Capabilities (${capEntries.length}): ${formatted}`);
    }
  }

  return lines.join('\n');
};

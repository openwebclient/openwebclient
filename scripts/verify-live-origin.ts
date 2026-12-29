#!/usr/bin/env node
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isRecord, sleep } from './cdpClient.ts';
import {
  DEFAULT_LIVE_ORIGIN_URL,
  DEFAULT_POLL_ATTEMPTS,
  DEFAULT_POLL_INTERVAL_MS,
  readExpectedSha,
} from './config/defaults.ts';
import { runLiveBrowserCheck } from './verifyLiveBrowser.ts';

/** CLI configuration for live deployed origin verification. */
export interface LiveOriginCheckConfig {
  readonly url: string;
  readonly expectedSha: string;
  readonly attempts: number;
  readonly intervalMs: number;
}

/** Parses CLI flags and composition-root defaults into `LiveOriginCheckConfig`. */
export const parseArgs = (argv: readonly string[], defaultExpectedSha = readExpectedSha()): LiveOriginCheckConfig => {
  const get = (flag: string, fallback: string): string => {
    const idx = argv.indexOf(flag);
    const val = idx >= 0 ? argv[idx + 1] : undefined;
    return val ? val : fallback;
  };
  return {
    url: get('--url', DEFAULT_LIVE_ORIGIN_URL).replace(/\/+$/, ''),
    expectedSha: get('--expected-sha', defaultExpectedSha),
    attempts: Number(get('--attempts', String(DEFAULT_POLL_ATTEMPTS))) || DEFAULT_POLL_ATTEMPTS,
    intervalMs: Number(get('--interval-ms', String(DEFAULT_POLL_INTERVAL_MS))) || DEFAULT_POLL_INTERVAL_MS,
  };
};

/** Polls `version.json` on the target origin until `commitSha` matches or attempts exhaust. */
export const pollVersionManifest = async (
  cfg: LiveOriginCheckConfig,
  fetchImpl: typeof fetch = fetch,
  sleepImpl: (ms: number) => Promise<void> = sleep,
): Promise<string> => {
  let observed = '';
  for (let i = 1; i <= cfg.attempts; i += 1) {
    try {
      const res = await fetchImpl(`${cfg.url}/version.json?cb=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const data: unknown = await res.json();
        observed = isRecord(data) && typeof data['commitSha'] === 'string' ? data['commitSha'] : '';
        if (!cfg.expectedSha || observed === cfg.expectedSha) return observed;
      }
    } catch {
      observed = 'fetch-retry';
    }
    if (i < cfg.attempts) await sleepImpl(cfg.intervalMs);
  }
  throw new Error(`version.json SHA mismatch after ${cfg.attempts} attempts: expected=${cfg.expectedSha}, observed=${observed}`);
};

const main = async (): Promise<void> => {
  const cfg = parseArgs(process.argv.slice(2));
  const commitSha = await pollVersionManifest(cfg);
  const dom = await runLiveBrowserCheck(cfg.url);

  console.log(JSON.stringify({
    ok: true,
    url: cfg.url,
    commitSha,
    dom,
    uiGateSummary: dom.uiGate?.report.summary ?? null,
    consoleErrors: 0,
    exceptions: 0,
    httpFailures: 0,
  }, null, 2));
  if (dom.uiGate) process.stderr.write(`\n${dom.uiGate.markdown}\n`);
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}

#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

/** Aggregated uncompressed and level-9 gzip byte metrics for a compiled JS directory. */
export interface DirSizeMetrics {
  readonly files: number;
  readonly rawBytes: number;
  readonly gzipBytes: number;
  readonly rawKb: number;
  readonly gzipKb: number;
}

export const measureJsDirectory = async (dir: string): Promise<DirSizeMetrics> => {
  return measureJsDirectories([dir]);
};

/** Maximum gzipped bundle budgets (in KiB) enforced for constrained smart-TV boot surfaces and per-domain ceilings. */
export const TV_BUDGETS_GZIP_KB = Object.freeze({
  core: 30,
  platform: 25,
  corePlusPlatform: 55,
  backend: 50,
  media: 50,
  chrome: 40,
  components: 165,
  // Upper monorepo sanity ceiling; per-domain caps above enforce real Smart TV boot-surface discipline.
  fullLibrary60Components: 320,
});

const measureJsDirectories = async (dirs: ReadonlyArray<string>): Promise<DirSizeMetrics> => {
  const chunks: Buffer[] = [];
  let rawBytes = 0;

  const walk = async (cur: string): Promise<void> => {
    let entries;
    try {
      entries = await fs.readdir(cur, { withFileTypes: true });
    } catch {
      return;
    }

    const sorted = [...entries].sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of sorted) {
      if (entry.name === '__tests__' || entry.name === '__fixtures__') continue;
      const full = path.join(cur, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
      } else if (entry.name.endsWith('.js')) {
        const buf = await fs.readFile(full);
        chunks.push(buf);
        rawBytes += buf.length;
      }
    }
  };

  for (const dir of dirs) await walk(dir);
  const gzipBytes = chunks.length > 0 ? zlib.gzipSync(Buffer.concat(chunks), { level: 9 }).length : 0;
  return Object.freeze({
    files: chunks.length,
    rawBytes,
    gzipBytes,
    rawKb: Number((rawBytes / 1024).toFixed(2)),
    gzipKb: Number((gzipBytes / 1024).toFixed(2)),
  });
};

export const runTvBudgetBenchmark = async (rootDir = ROOT) => {
  const pkgs = path.join(rootDir, 'packages');
  const distDirs = (names: ReadonlyArray<string>): string[] =>
    names.map((name) => path.join(pkgs, name, 'dist'));

  const [core, platform, backend, media, components, chrome, fullLibrary, devHarness] = await Promise.all([
    measureJsDirectory(path.join(pkgs, 'core', 'dist')),
    measureJsDirectory(path.join(pkgs, 'platform', 'dist')),
    measureJsDirectories(distDirs(['transport', 'backend-contract', 'backend-jellyfin', 'backend-ott', 'client-env-config'])),
    measureJsDirectories(distDirs(['media-parsers', 'media-core', 'media-syncplay', 'subtitle-ass', 'playback-drm', 'playback-steering', 'playback-core', 'playback-driver-html', 'playback-driver-tizen', 'playback-driver-shaka', 'media-ads'])),
    measureJsDirectories(distDirs(['ui-tokens', 'ui-kit', 'ui-player', 'ui-player-chrome', 'ui-catalog', 'ui-account', 'ui-recycler', 'ui-reader'])),
    measureJsDirectory(path.join(pkgs, 'ui-chrome', 'dist')),
    measureJsDirectories(
      distDirs([
        'data-types', 'primitives', 'spatial-nav', 'viewport-reclaimer', 'shortcut-registry', 'qr-svg',
        'transport', 'media-parsers', 'ui-tokens', 'core', 'platform', 'device-profiles', 'platform-billing',
        'backend-contract', 'backend-jellyfin', 'backend-ott', 'client-env-config',
        'media-core', 'media-syncplay', 'subtitle-ass', 'playback-drm', 'playback-steering', 'playback-core', 'playback-driver-html', 'playback-driver-tizen', 'playback-driver-shaka', 'media-ads',
        'ui-kit', 'ui-player', 'ui-player-chrome', 'ui-catalog', 'ui-account', 'ui-recycler', 'ui-reader',
      ]),
    ),
    measureJsDirectories(distDirs(['backend-mock', 'backend-conformance'])),
  ]);

  const corePlusPlatformGzipKb = Number((core.gzipKb + platform.gzipKb).toFixed(2));
  const violations: string[] = [];

  const domainChecks: ReadonlyArray<readonly [string, number, number]> = [
    ['core', core.gzipKb, TV_BUDGETS_GZIP_KB.core],
    ['platform', platform.gzipKb, TV_BUDGETS_GZIP_KB.platform],
    ['core+platform', corePlusPlatformGzipKb, TV_BUDGETS_GZIP_KB.corePlusPlatform],
    ['backend', backend.gzipKb, TV_BUDGETS_GZIP_KB.backend],
    ['media', media.gzipKb, TV_BUDGETS_GZIP_KB.media],
    ['chrome', chrome.gzipKb, TV_BUDGETS_GZIP_KB.chrome],
    ['components', components.gzipKb, TV_BUDGETS_GZIP_KB.components],
    ['fullLibrary', fullLibrary.gzipKb, TV_BUDGETS_GZIP_KB.fullLibrary60Components],
  ];

  for (const [label, actualKb, ceilingKb] of domainChecks) {
    if (actualKb > ceilingKb) {
      violations.push(`${label} gzip ${actualKb}KB > ${ceilingKb}KB`);
    }
  }

  return Object.freeze({
    ok: violations.length === 0,
    budgetsGzipKb: TV_BUDGETS_GZIP_KB,
    domains: { core, platform, backend, media, components, chrome },
    corePlusPlatformGzipKb,
    fullLibrary,
    devHarness,
    violations,
  });
};

/** Enforcement mode for Smart TV bundle budget checks (`enforce` by default; `warn` for advisory). */
export type TvBudgetMode = 'enforce' | 'warn';

/** Resolves `TV_BUDGET_MODE`, defaulting strictly to `'enforce'`. */
export const resolveTvBudgetMode = (raw = process.env['TV_BUDGET_MODE']): TvBudgetMode =>
  raw === 'warn' ? 'warn' : 'enforce';

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const mode = resolveTvBudgetMode();
  const report = await runTvBudgetBenchmark();
  console.log(JSON.stringify({ ...report, mode }, null, 2));
  if (!report.ok && mode === 'enforce') process.exit(1);
}

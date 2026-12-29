#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

/** Maximum gzipped eager-boot bundle budget (KiB) for the Workbench SPA container. */
export const WORKBENCH_EAGER_BUDGET_GZIP_KB = 55;

/** Lazy-only packages forbidden from entering the Workbench eager-boot module graph. */
export const FORBIDDEN_EAGER_PACKAGES: readonly string[] = Object.freeze([
  'packages/playback-driver-shaka/',
  'packages/playback-driver-html/',
  'packages/playback-driver-tizen/',
  'packages/ui-player/',
  'packages/media-parsers/',
  'packages/ui-reader/',
  'packages/ui-account/',
]);

/** Structured report returned by `checkWorkbenchBundles`. */
export interface ContainerBundleReport {
  readonly ok: boolean;
  readonly entry: string;
  readonly eagerGzipKb: number;
  readonly maxEagerGzipKb: number;
  readonly eagerChunks: readonly { readonly fileName: string; readonly gzipKb: number; readonly rawBytes: number }[];
  readonly preloadedHrefs: readonly string[];
  readonly violations: readonly string[];
}

interface ManifestChunk {
  readonly fileName: string;
  readonly imports?: readonly string[];
  readonly moduleIds?: readonly string[];
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

const toStringList = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((item): item is string => typeof item === 'string') : [];

const parseManifest = (raw: unknown): { readonly entry: string; readonly chunks: readonly ManifestChunk[] } => {
  if (!isRecord(raw)) return { entry: '', chunks: [] };
  const entryRaw = Reflect.get(raw, 'entry');
  const chunksRaw = Reflect.get(raw, 'chunks');

  const entry = typeof entryRaw === 'string' ? entryRaw : '';
  const chunks: ManifestChunk[] = [];

  if (Array.isArray(chunksRaw)) {
    for (const item of chunksRaw) {
      if (!isRecord(item)) continue;
      const fileName = Reflect.get(item, 'fileName');
      if (typeof fileName !== 'string' || !fileName) continue;

      chunks.push({
        fileName,
        imports: toStringList(Reflect.get(item, 'imports')),
        moduleIds: toStringList(Reflect.get(item, 'moduleIds')),
      });
    }
  }

  return { entry, chunks };
};

const extractPreloads = (html: string): { readonly hrefs: string[]; readonly hasStaticRelativePreload: boolean } => {
  const hrefs: string[] = [];
  let hasStaticRelativePreload = false;
  for (const m of html.matchAll(/<link\b[^>]*rel=["']modulepreload["'][^>]*\bhref=["']([^"']+)["'][^>]*>/gi)) {
    if (!m[1]) continue;
    if (/^(?:\.\/)?assets\//.test(m[1])) hasStaticRelativePreload = true;
    hrefs.push(m[1].replace(/^\.\//, '').replace(/^\/+/, ''));
  }

  if (html.includes('__BUILD_ONCE_RESOLVE_ASSET__') && html.includes('modulepreload')) {
    for (const m of html.matchAll(/assets\/core-runtime-[^"'\s<>]+\.js/g)) {
      if (m[0] && !hrefs.includes(m[0])) hrefs.push(m[0]);
    }
  }
  return { hrefs, hasStaticRelativePreload };
};

/** Evaluates `dist/bundle-manifest.json` and `dist/index.html` for eager-boot budget, preloads, and lazy isolation. */
export const checkWorkbenchBundles = async (
  rootDir = ROOT,
  maxEagerGzipKb = WORKBENCH_EAGER_BUDGET_GZIP_KB,
): Promise<ContainerBundleReport> => {
  const distDir = path.join(rootDir, 'dist');
  const html = await fs.readFile(path.join(distDir, 'index.html'), 'utf8');
  const manifestRaw: unknown = JSON.parse(await fs.readFile(path.join(distDir, 'bundle-manifest.json'), 'utf8'));
  const { entry, chunks } = parseManifest(manifestRaw);
  const chunkMap = new Map<string, ManifestChunk>(chunks.map((c) => [c.fileName, c]));

  const visited = new Set<string>();
  const queue: string[] = entry ? [entry] : [];
  const buffers: Buffer[] = [];
  const eagerChunks: Array<{ fileName: string; gzipKb: number; rawBytes: number }> = [];
  const violations: string[] = [];
  if (!entry) violations.push('Missing entry field in dist/bundle-manifest.json.');

  while (queue.length > 0) {
    const file = queue.shift() ?? '';
    if (!file || visited.has(file)) continue;
    visited.add(file);

    const buf = await fs.readFile(path.join(distDir, file));
    const gz = zlib.gzipSync(buf, { level: 9 }).length;
    buffers.push(buf);
    eagerChunks.push({ fileName: file, gzipKb: Number((gz / 1024).toFixed(2)), rawBytes: buf.length });

    for (const dep of chunkMap.get(file)?.imports ?? []) {
      if (!visited.has(dep)) queue.push(dep);
    }
  }

  const eagerGzipKb = Number(((buffers.length > 0 ? zlib.gzipSync(Buffer.concat(buffers), { level: 9 }).length : 0) / 1024).toFixed(2));
  if (eagerGzipKb > maxEagerGzipKb) violations.push(`Eager boot ${eagerGzipKb} KB gzip exceeds ${maxEagerGzipKb} KB.`);

  const { hrefs: preloadedHrefs, hasStaticRelativePreload } = extractPreloads(html);
  if (hasStaticRelativePreload) {
    violations.push('Static relative <link rel="modulepreload" href="assets/..."> breaks nested deep links.');
  }
  if (!preloadedHrefs.some((href) => href.includes('core-runtime'))) {
    violations.push('Missing runtime-resolved modulepreload for core-runtime chunk in dist/index.html.');
  }

  for (const pkg of FORBIDDEN_EAGER_PACKAGES) {
    for (const file of visited) {
      if ((chunkMap.get(file)?.moduleIds ?? []).some((id) => id.includes(pkg))) {
        violations.push(`Forbidden lazy-only package "${pkg}" found in eager chunk "${file}".`);
        break;
      }
    }
  }

  return { ok: violations.length === 0, entry, eagerGzipKb, maxEagerGzipKb, eagerChunks, preloadedHrefs, violations };
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await checkWorkbenchBundles();
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exit(1);
}

#!/usr/bin/env node
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

/** Canonical 11 Workbench routes audited by `qualify:workbench`. */
export const WORKBENCH_QUALIFY_ROUTES: readonly string[] = Object.freeze([
  '/', '/browse', '/live-tv', '/search', '/library', '/comics',
  '/watchlist', '/open-media', '/profiles', '/settings', '/player',
]);

/** Canonical 3 viewports audited by `qualify:workbench`. */
export const WORKBENCH_QUALIFY_VIEWPORTS: readonly string[] = Object.freeze([
  'desktop-dark', 'desktop-light', 'mobile',
]);

const MIME_TYPES: Readonly<Record<string, string>> = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
});

/** Builds CLI arguments for `build-once-deploy qualify` with `--allow-mocks publicDomainStreams`. */
export const buildQualifyArgs = (url: string, distDir: string, extraArgs: readonly string[] = []): string[] => [
  'qualify',
  '--url', url,
  '--routes', WORKBENCH_QUALIFY_ROUTES.join(','),
  '--viewports', WORKBENCH_QUALIFY_VIEWPORTS.join(','),
  '--dist-dir', distDir,
  '--allow-mocks', 'publicDomainStreams',
  ...extraArgs,
];

/** Resolves a request path under `distDir`, falling back to `index.html` for SPA routes. */
export const resolveSpaAssetPath = (distDir: string, reqUrl: string): string => {
  const cleanUrl = (reqUrl.split('?')[0] ?? '/').replace(/^\/+/, '');
  const candidate = path.resolve(distDir, cleanUrl || 'index.html');
  if (candidate.startsWith(distDir) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return candidate;
  }
  return path.join(distDir, 'index.html');
};

/** Starts a local static SPA server for `distDir` and returns its base URL and close handle. */
export const serveDistSpa = async (distDir: string): Promise<{ readonly url: string; readonly close: () => Promise<void> }> => {
  const server = http.createServer((req, res) => {
    const filePath = resolveSpaAssetPath(distDir, req.url ?? '/');
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    server.close();
    throw new Error('Failed to bind local Workbench qualification server.');
  }

  return {
    url: `http://127.0.0.1:${addr.port}`,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
};

/** Resolves the `build-once-spa` CLI command (`DEPLOY_CLI_BIN` -> local `.bin` -> global). */
export const resolveDeployCliCommand = (
  rootDir: string = ROOT,
  env: NodeJS.ProcessEnv = process.env,
  existsSyncImpl: (p: string) => boolean = fs.existsSync,
): { readonly cmd: string; readonly prefixArgs: readonly string[] } => {
  const cliBin = env['DEPLOY_CLI_BIN']?.trim();
  if (cliBin) return { cmd: process.execPath, prefixArgs: [cliBin] };

  const localBin = path.join(rootDir, 'node_modules', '.bin', 'build-once-spa');
  if (existsSyncImpl(localBin)) return { cmd: localBin, prefixArgs: [] };

  return { cmd: 'build-once-spa', prefixArgs: [] };
};

const runCli = (cmd: string, args: readonly string[]): Promise<number> =>
  new Promise<number>((resolve, reject) => {
    const child = spawn(cmd, [...args], { cwd: ROOT, stdio: 'inherit' });
    child.on('error', reject);
    child.on('close', (code) => resolve(code ?? 1));
  });

/** Runs `build-once-deploy qualify` against the built Workbench `dist/` directory. */
export const main = async (argv: readonly string[] = process.argv.slice(2)): Promise<void> => {
  const distDir = path.join(ROOT, 'dist');
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    throw new Error('Missing dist/index.html. Run `npm run build` before `npm run qualify:workbench`.');
  }

  const server = await serveDistSpa(distDir);
  try {
    const { cmd, prefixArgs } = resolveDeployCliCommand();
    const args = buildQualifyArgs(server.url, distDir, argv);
    const exitCode = await runCli(cmd, [...prefixArgs, ...args]);
    if (exitCode !== 0) process.exitCode = exitCode;
  } finally {
    await server.close();
  }
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}

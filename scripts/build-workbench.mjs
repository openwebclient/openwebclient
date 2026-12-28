#!/usr/bin/env node
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { stampVersionManifest } from '@build-once-spa/deploy-cli';
import { transformAppShellHtml } from '@build-once-spa/runtime-base-path';
import { createViteRuntimeBootstrapScript } from '@build-once-spa/vite';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

/**
 * Injects `@build-once-spa/vite` runtime base-path bootstrap, hashed entry path,
 * and declarative `mode: 'delayed'` zero-flash app-shell CSS/markup + modulepreload.
 */
export function buildWorkbenchHtml(rawHtml, hashedRel) {
  const bootstrapScript = `<script>${createViteRuntimeBootstrapScript()}</script>`;
  const hydratedHtml = rawHtml
    .replace('<!-- __BUILD_ONCE_BOOTSTRAP__ -->', bootstrapScript)
    .replace('assets/workbench-app.js', hashedRel);

  return transformAppShellHtml(hydratedHtml, {
    mode: 'delayed',
    rootSelector: '#workbench-boot-shell',
    label: 'OpenClient Workbench',
    delayMs: 180,
    accentColor: '#e50914',
    styleId: 'workbench-app-shell-css',
    modulePreloads: [hashedRel],
    criticalCss: '#workbench-boot-shell { position: fixed; inset: 0; z-index: 90; pointer-events: none; }',
  });
}

async function main() {
  await fs.rm(DIST, { recursive: true, force: true });
  await fs.mkdir(path.join(DIST, 'assets'), { recursive: true });

  // Code-split workbench + library into a content-hashed ESM entry + lazy route/component chunks
  const rolldownBin = path.join(ROOT, 'node_modules', '.bin', 'rolldown');
  const entryFile = path.join(ROOT, 'apps', 'workbench', 'src', 'main.ts');
  const assetsDir = path.join(DIST, 'assets');
  const tempEntryName = 'main.js';
  await execFileAsync(rolldownBin, [
    entryFile,
    '-d',
    assetsDir,
    '-f',
    'esm',
    '-p',
    'browser',
    '-m',
  ]);

  const tempBundle = path.join(assetsDir, tempEntryName);
  const bundleBytes = await fs.readFile(tempBundle);
  const hash = createHash('sha256').update(bundleBytes).digest('hex').slice(0, 8);
  const hashedFile = `workbench-app.${hash}.js`;
  const hashedRel = `assets/${hashedFile}`;
  await fs.rename(tempBundle, path.join(DIST, hashedRel));

  for (const file of await fs.readdir(assetsDir)) {
    if (!file.endsWith('.js') || file === hashedFile) continue;
    const chunkPath = path.join(assetsDir, file);
    const content = await fs.readFile(chunkPath, 'utf8');
    if (content.includes(`./${tempEntryName}`)) {
      await fs.writeFile(chunkPath, content.replaceAll(`./${tempEntryName}`, `./${hashedFile}`), 'utf8');
    }
  }

  // Inject @build-once-spa/vite runtime base-path bootstrap, content-hashed asset path, and delayed app shell
  const rawHtml = await fs.readFile(path.join(ROOT, 'apps', 'workbench', 'index.html'), 'utf8');
  const html = buildWorkbenchHtml(rawHtml, hashedRel);
  await fs.writeFile(path.join(DIST, 'index.html'), html, 'utf8');

  // Bundle Google Shaka Player locally (zero external CDN dependency)
  const shakaSrc = path.join(ROOT, 'node_modules', 'shaka-player', 'dist', 'shaka-player.compiled.js');
  await fs.mkdir(path.join(DIST, 'vendor', 'shaka-player'), { recursive: true });
  await fs.copyFile(shakaSrc, path.join(DIST, 'vendor', 'shaka-player', 'shaka-player.compiled.js'));

  // Copy real 16:9 cinema artwork stills into dist/artwork/
  const artworkSrcDir = path.join(ROOT, 'apps', 'workbench', 'src', 'assets', 'artwork');
  const artworkDistDir = path.join(DIST, 'artwork');
  await fs.mkdir(artworkDistDir, { recursive: true });
  for (const file of await fs.readdir(artworkSrcDir)) {
    if (file.endsWith('.jpg') || file.endsWith('.png') || file.endsWith('.webp')) {
      await fs.copyFile(path.join(artworkSrcDir, file), path.join(artworkDistDir, file));
    }
  }

  // Stamp version.json via @build-once-spa/deploy-cli
  const commitSha = process.env.GITHUB_SHA || '1111aaaa2222bbbb';
  const ref = process.env.GITHUB_REF_NAME || 'main';
  await stampVersionManifest(DIST, {
    commitSha,
    ref,
    appName: 'shared-browser-client-workbench',
  });

  console.log(`Built content-hashed workbench (${hashedRel}) into`, DIST);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

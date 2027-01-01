#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';

import { stampVersionManifest } from '@build-once-spa/deploy-cli';
import { copyJassubAssets } from './copy-jassub-assets.mjs';
import { transformAppShellHtml } from '@build-once-spa/runtime-base-path';
import { createViteRuntimeBootstrapScript } from '@build-once-spa/vite';
import { APP_SHELL_STYLES, renderAppShellMarkup } from '@openwebclient/ui-chrome/shell';
import { SBC_CINEMA_SHELL_CSS } from '@openwebclient/ui-tokens';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

const toPosixRel = (absPath) => path.relative(ROOT, absPath).split(path.sep).join('/');

/**
 * Injects `@build-once-spa/vite` runtime base-path bootstrap, hashed entry path,
 * modulepreload links for core chunks, and declarative delayed app-shell CSS/markup.
 */
export function buildWorkbenchHtml(rawHtml, hashedRel, preloadHrefs = []) {
  const bootstrapScript = `<script>${createViteRuntimeBootstrapScript()}</script>`;
  const preloadScript = preloadHrefs.length > 0
    ? `<script>(function(){var r=window.__BUILD_ONCE_RESOLVE_ASSET__;if(typeof r!=='function')return;${JSON.stringify(preloadHrefs)}.forEach(function(h){var l=document.createElement('link');l.rel='modulepreload';l.href=r(h);document.head.appendChild(l);});})();</script>`
    : '';
  const headInjection = preloadScript ? `${bootstrapScript}\n  ${preloadScript}` : bootstrapScript;
  const shellCss = `<style id="openclient-shell-css">${SBC_CINEMA_SHELL_CSS}\n${APP_SHELL_STYLES}</style>`;
  const shellMarkup = renderAppShellMarkup({
    navId: 'nav',
    mainId: 'main-content',
    personaSlot: false,
    notificationsId: 'notifications',
    tourSlot: false,
    viewHostId: 'openclient-view-host',
    glossaryId: 'workbench-glossary',
    audioBarId: 'workbench-audio-bar',
    diagnosticsId: 'diagnostics',
    layoutInspectorId: 'layout-inspector',
    devToolsId: 'devtools-overlay',
    navLayout: 'top-bar',
    extraMainTopHtml: [
      '<span class="sbc-sr-only">OpenClient Component Workbench</span>',
      '<div class="capability-strip" id="capability-strip">',
      '<span id="device-capability-summary">Desktop Browser · Widescreen</span>',
      '<span id="backend-capability-summary">Jellyfin Server DI</span>',
      '</div>',
      '<div class="sbc-action-feedback sbc-sr-only" id="action-feedback" role="status" aria-live="polite" aria-atomic="true" data-state="idle"></div>',
    ].join(''),
    extraFooterTopHtml: [
      '<div class="downloads-slot" id="downloads-slot" hidden><sbc-downloads-panel id="downloads-panel"></sbc-downloads-panel></div>',
      '<div class="workbench-lab-panels" id="workbench-lab-panels">',
      '<sbc-guided-tour id="guided-tour-bar" aria-label="Interactive Guided Walkthrough"></sbc-guided-tour>',
      '<sbc-persona-lens id="role-perspective-panel" aria-label="Role-Perspective Deep Dive"></sbc-persona-lens>',
      '</div>',
      '<div class="workbench-version-bar"><sbc-app-version id="workbench-app-version"></sbc-app-version></div>',
    ].join(''),
  });

  const hydratedHtml = rawHtml
    .replace('<!-- __BUILD_ONCE_BOOTSTRAP__ -->', headInjection)
    .replace('<!-- __OPENCLIENT_SHELL_CSS__ -->', shellCss)
    .replace('<!-- __OPENCLIENT_APP_SHELL__ -->', shellMarkup)
    .replace('assets/workbench-app.js', hashedRel);

  return transformAppShellHtml(hydratedHtml, {
    mode: 'delayed',
    rootSelector: '#workbench-boot-shell',
    label: 'OpenClient Workbench',
    delayMs: 180,
    accentColor: '#e50914',
    styleId: 'workbench-app-shell-css',
    criticalCss: '#workbench-boot-shell { position: fixed; inset: 0; z-index: 90; pointer-events: none; }',
  });
}

async function main() {
  await fs.rm(DIST, { recursive: true, force: true });
  const assetsDir = path.join(DIST, 'assets');
  await fs.mkdir(assetsDir, { recursive: true });

  const entryFile = path.join(ROOT, 'apps', 'workbench', 'src', 'main.ts');
  const bundle = await rolldown({
    input: entryFile,
    platform: 'browser',
    plugins: [
      {
        name: 'subpath-src-imports',
        resolveId(source) {
          if (source.startsWith('#src/')) {
            const rel = source.slice('#src/'.length).replace(/\.js$/, '.ts');
            return path.join(ROOT, 'src', rel);
          }
          return null;
        },
      },
    ],
  });
  const { output } = await bundle.write({
    dir: assetsDir,
    format: 'esm',
    minify: true,
    entryFileNames: 'workbench-app.[hash].js',
    chunkFileNames: '[name]-[hash].js',
    hashCharacters: 'hex',
    codeSplitting: {
      groups: [
        {
          name: 'core-runtime',
          test: /packages\/(core|platform|primitives|ui-tokens)\//,
        },
      ],
    },
  });
  await bundle.close();

  const chunks = output
    .filter((item) => item.type === 'chunk')
    .map((item) => ({
      fileName: `assets/${item.fileName}`,
      isEntry: item.isEntry,
      imports: item.imports.map((dep) => `assets/${dep}`),
      dynamicImports: item.dynamicImports.map((dep) => `assets/${dep}`),
      moduleIds: item.moduleIds.map(toPosixRel),
    }));

  const entryChunk = chunks.find((c) => c.isEntry);
  if (!entryChunk) throw new Error('Rolldown did not emit an entry chunk for workbench.');

  const corePreloads = chunks
    .filter((c) => c.fileName.startsWith('assets/core-runtime-'))
    .map((c) => c.fileName);

  await fs.writeFile(
    path.join(DIST, 'bundle-manifest.json'),
    JSON.stringify({ entry: entryChunk.fileName, chunks }, null, 2),
    'utf8',
  );

  const rawHtml = await fs.readFile(path.join(ROOT, 'apps', 'workbench', 'index.html'), 'utf8');
  const html = buildWorkbenchHtml(rawHtml, entryChunk.fileName, corePreloads);
  await fs.writeFile(path.join(DIST, 'index.html'), html, 'utf8');

  const shakaSrc = path.join(ROOT, 'node_modules', 'shaka-player', 'dist', 'shaka-player.compiled.js');
  await fs.mkdir(path.join(DIST, 'vendor', 'shaka-player'), { recursive: true });
  await fs.copyFile(shakaSrc, path.join(DIST, 'vendor', 'shaka-player', 'shaka-player.compiled.js'));

  await copyJassubAssets(ROOT, DIST);

  const artworkSrcDir = path.join(ROOT, 'packages', 'backend-mock', 'assets', 'artwork');
  const artworkDistDir = path.join(DIST, 'artwork');
  await fs.mkdir(artworkDistDir, { recursive: true });
  for (const file of await fs.readdir(artworkSrcDir)) {
    if (file.endsWith('.jpg') || file.endsWith('.png') || file.endsWith('.webp')) {
      await fs.copyFile(path.join(artworkSrcDir, file), path.join(artworkDistDir, file));
    }
  }

  const commitSha = process.env.GITHUB_SHA || '1111aaaa2222bbbb';
  const ref = process.env.GITHUB_REF_NAME || 'main';
  await stampVersionManifest(DIST, {
    commitSha,
    ref,
    appName: 'shared-browser-client-workbench',
  });

  console.log(`Built content-hashed workbench (${entryChunk.fileName}) into`, DIST);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

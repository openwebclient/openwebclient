import fs from 'node:fs/promises';
import path from 'node:path';
import { rolldown } from 'rolldown';

const JASSUB_WASM_FILES = [
  'jassub-worker.js',
  'jassub-worker.wasm',
  'jassub-worker-modern.js',
  'jassub-worker-modern.wasm',
];

/** Copies JASSUB WASM/font assets and bundles the module worker into `dist/assets/jassub/`. */
export async function copyJassubAssets(rootDir, distDir) {
  const jassubDistDir = path.join(rootDir, 'node_modules', 'jassub', 'dist');
  const outDir = path.join(distDir, 'assets', 'jassub');
  await fs.mkdir(outDir, { recursive: true });

  await fs.copyFile(path.join(jassubDistDir, 'default.woff2'), path.join(outDir, 'default.woff2'));
  for (const file of JASSUB_WASM_FILES) {
    await fs.copyFile(path.join(jassubDistDir, 'wasm', file), path.join(outDir, file));
  }

  const workerBundle = await rolldown({
    input: path.join(jassubDistDir, 'worker', 'worker.js'),
    platform: 'browser',
  });
  await workerBundle.write({
    file: path.join(outDir, 'worker.js'),
    format: 'esm',
    codeSplitting: false,
    minify: true,
  });
  await workerBundle.close();
}

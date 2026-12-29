#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPublishPlan } from '@build-once-spa/npm-publisher';
import { COMPONENT_PACKAGE_SCOPE } from '../src/packaging/index.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PACKAGES_DIR = path.join(ROOT, 'packages');

/** Publishable package directory and manifest coordinates resolved in topological order. */
export interface InteractivePublishTarget {
  readonly name: string;
  readonly version: string;
  readonly dir: string;
}

const isVersionPublished = (name: string, version: string): boolean => {
  const check = spawnSync('npm', ['view', `${name}@${version}`, 'version', '--prefer-online'], {
    encoding: 'utf8',
  });

  return check.status === 0 && check.stdout.trim() === version;
};

export const resolveTargets = async (): Promise<readonly InteractivePublishTarget[]> => {
  const parsed: unknown = JSON.parse(await fs.readFile(path.join(ROOT, 'package.json'), 'utf8'));
  const rootName = typeof parsed === 'object' && parsed !== null ? Reflect.get(parsed, 'name') : undefined;
  const rootVersion = typeof parsed === 'object' && parsed !== null ? Reflect.get(parsed, 'version') : undefined;
  if (typeof rootName !== 'string' || typeof rootVersion !== 'string') {
    throw new Error('Root package.json missing string name/version');
  }
  const plan = await buildPublishPlan({
    packagesDir: PACKAGES_DIR,
    scope: COMPONENT_PACKAGE_SCOPE,
    skipRegistryCheck: true,
  });

  if (!plan.ok) {
    throw new Error(`Invalid publish plan: ${JSON.stringify(plan.entries, null, 2)}`);
  }

  return [
    ...plan.entries.map((entry) => ({
      name: entry.name,
      version: entry.version,
      dir: entry.dir,
    })),
    { name: rootName, version: rootVersion, dir: ROOT },
  ];
};

const main = async (): Promise<void> => {
  const dryRun = process.argv.includes('--dry-run');
  const targets = await resolveTargets();
  let published = 0;
  let skipped = 0;
  let warnings = 0;

  for (const target of targets) {
    if (!dryRun && isVersionPublished(target.name, target.version)) {
      console.log(`[skip] ${target.name}@${target.version} already live`);
      skipped += 1;
      continue;
    }

    const args = dryRun
      ? ['publish', '--access', 'public', '--dry-run']
      : ['publish', '--access', 'public'];
    console.log(`\n==> ${dryRun ? 'Dry-run' : 'Publishing'} ${target.name}@${target.version}`);

    const res = spawnSync('npm', args, { cwd: target.dir, stdio: 'inherit' });
    if (res.status === 0) {
      published += 1;
    } else {
      console.log(`[warn] ${target.name} exited ${res.status ?? 1} (continuing)`);
      warnings += 1;
    }
  }

  console.log(`\nSummary: ok=${published}, skipped=${skipped}, warnings=${warnings}`);
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}

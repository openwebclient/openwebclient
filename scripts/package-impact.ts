#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const PACKAGES_DIR = path.join(REPO_ROOT, 'packages');

interface WorkspacePkgInfo {
  readonly name: string;
  readonly dirName: string;
  readonly internalDeps: ReadonlyArray<string>;
}

interface ExternalConsumer {
  readonly repo: string;
  readonly dependency: string;
  readonly range: string;
}

const isRecord = (val: unknown): val is Record<string, unknown> => {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
};

const readStringMap = (val: unknown): Record<string, string> => {
  if (!isRecord(val)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(val)) {
    if (typeof v === 'string') out[k] = v;
  }
  return out;
};

const loadWorkspacePackages = async (): Promise<ReadonlyArray<WorkspacePkgInfo>> => {
  const entries = await fs.readdir(PACKAGES_DIR, { withFileTypes: true });
  const pkgs: WorkspacePkgInfo[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;

    const raw = await fs.readFile(path.join(PACKAGES_DIR, entry.name, 'package.json'), 'utf8');
    const parsed: unknown = JSON.parse(raw);
    const pkg = isRecord(parsed) ? parsed : null;
    const pkgName = typeof pkg?.['name'] === 'string' ? pkg['name'] : entry.name;
    const deps = readStringMap(pkg?.['dependencies']);
    const internalDeps = Object.keys(deps).filter((dep) => dep.startsWith('@openwebclient/')).sort();

    pkgs.push({ name: pkgName, dirName: entry.name, internalDeps });
  }

  return pkgs;
};

const readExampleDirs = async (sibRoot: string): Promise<ReadonlyArray<string>> => {
  try {
    const entries = await fs.readdir(path.join(sibRoot, 'examples'), { withFileTypes: true });
    return entries.filter((e) => e.isDirectory()).map((e) => e.name);
  } catch {
    return [];
  }
};

const discoverExternalConsumers = async (affectedNames: ReadonlySet<string>): Promise<ExternalConsumer[]> => {
  const workspaceParent = path.resolve(REPO_ROOT, '..');
  const out: ExternalConsumer[] = [];
  let siblings;
  try {
    siblings = await fs.readdir(workspaceParent, { withFileTypes: true });
  } catch {
    return out;
  }

  const checkManifest = async (label: string, manifestPath: string): Promise<void> => {
    try {
      const parsedJson: unknown = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
      const parsed = isRecord(parsedJson) ? parsedJson : null;
      const allDeps = { ...readStringMap(parsed?.['devDependencies']), ...readStringMap(parsed?.['dependencies']) };
      for (const [dep, range] of Object.entries(allDeps)) {
        if (dep === 'shared-browser-client-components' || affectedNames.has(dep)) {
          out.push({ repo: label, dependency: dep, range });
        }
      }
    } catch {
      return;
    }
  };

  for (const sib of siblings) {
    if (!sib.isDirectory() || sib.name.startsWith('.') || sib.name === path.basename(REPO_ROOT)) continue;
    const sibRoot = path.join(workspaceParent, sib.name);
    await checkManifest(sib.name, path.join(sibRoot, 'package.json'));
    for (const exName of await readExampleDirs(sibRoot)) {
      await checkManifest(`${sib.name}/examples/${exName}`, path.join(sibRoot, 'examples', exName, 'package.json'));
    }
  }

  return out.sort((a, b) => a.repo.localeCompare(b.repo) || a.dependency.localeCompare(b.dependency));
};

/** Resolves upstream/downstream package impact for a workspace package or file path. */
export const computePackageImpact = async (target: string) => {
  const specs = await loadWorkspacePackages();
  const clean = target.replace(/\\/g, '/').replace(/^\.\//, '');
  const owner = specs.find((s) => s.name === clean || s.dirName === clean || clean.startsWith(`packages/${s.dirName}/`));
  if (!owner) return null;

  const direct = specs.filter((s) => s.internalDeps.includes(owner.name)).map((s) => s.name);
  const transitive = new Set<string>(direct);

  let grew = true;
  while (grew) {
    grew = false;
    for (const spec of specs) {
      if (!transitive.has(spec.name) && spec.internalDeps.some((d) => transitive.has(d))) {
        transitive.add(spec.name);
        grew = true;
      }
    }
  }

  const affectedSet = new Set<string>([owner.name, ...transitive]);
  return {
    input: path.normalize(target), ownerPackage: owner.name, packageDirectory: `packages/${owner.dirName}`,
    upstreamInternalDeps: owner.internalDeps, directDownstreamPackages: direct,
    allAffectedDownstreamPackages: [...transitive],
    externalWorkspaceConsumers: await discoverExternalConsumers(affectedSet),
  };
};

const findImpact = async (target: string): Promise<void> => {
  const report = await computePackageImpact(target);
  if (!report) {
    console.error(`No @openwebclient package owns "${target}". Pass a package name or packages/<pkg>/... path.`);
    process.exit(1);
  }
  console.log(JSON.stringify(report, null, 2));
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const query = process.argv[2];
  if (!query) {
    console.error('Usage: npm run graph:impact -- <packages/<pkg>/src/file.ts | @openwebclient/pkg>');
    process.exit(1);
  }
  await findImpact(query);
}

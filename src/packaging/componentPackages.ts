import type { ComponentPackageSpec } from './packageSpecs.ts';

export {
  COMPONENT_PACKAGE_SCOPE,
  COMPONENT_PACKAGE_SPECS,
  type ComponentPackageSpec,
  type PackageSourceKind,
} from './packageSpecs.ts';

export const buildComponentPackageManifest = (
  spec: ComponentPackageSpec,
  version: string,
  options: { registryUrl?: string; access?: 'public' | 'restricted' } = {},
): Record<string, unknown> => {
  const dependencies: Record<string, string> = { ...spec.externalDeps };
  for (const dep of spec.internalDeps) {
    dependencies[dep] = `^${version}`;
  }

  const exportsField: Record<string, unknown> = {
    '.': {
      '@openclient/source': './src/index.ts',
      types: './dist/index.d.ts',
      import: './dist/index.js',
    },
  };

  if (spec.subpathExports) {
    for (const [subpath, target] of Object.entries(spec.subpathExports)) {
      exportsField[subpath] = { types: `${target}.d.ts`, import: `${target}.js` };
    }
  }
  exportsField['./*'] = { types: './dist/*.d.ts', import: './dist/*.js' };

  return {
    name: spec.name,
    version,
    description: spec.description,
    type: 'module',
    sideEffects: false,
    main: './dist/index.js',
    types: './dist/index.d.ts',
    exports: exportsField,
    files: ['dist', 'src'],
    repository: {
      type: 'git',
      url: 'https://github.com/openwebclient/openwebclient.git',
      directory: `packages/${spec.dirName}`,
    },
    dependencies,
    publishConfig: {
      access: options.access ?? 'public',
      ...(options.registryUrl ? { registry: options.registryUrl } : {}),
    },
    license: 'MIT',
  };
};

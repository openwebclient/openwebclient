import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  COMPONENT_REGISTRY,
  createEventBus,
  createInMemoryBackendAdapter,
  registerAllComponents,
} from '#all/index';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PACKAGING_INDEX = path.resolve(__dirname, '..', '..', '..', '..', 'src', 'packaging', 'index.ts');

function readProp(value: unknown, key: string): unknown {
  return value && typeof value === 'object' ? Reflect.get(value, key) : undefined;
}

describe('@openwebclient/all root umbrella & packaging manifest', () => {
  it('should re-export core, backend, and component registry symbols from root index', () => {
    const bus = createEventBus();
    const backend = createInMemoryBackendAdapter({ flavor: 'jellyfin' });
    assert.equal(typeof bus.emit, 'function');
    assert.equal(backend.id, 'jellyfin-in-memory');
    assert.ok(Object.keys(COMPONENT_REGISTRY).length >= 60);
    assert.equal(typeof registerAllComponents, 'function');
  });

  it('should emit wildcard exports for domain packages, subpath exports for umbrella package, and optional registry publishConfig', async () => {
    const mod: unknown = await import(pathToFileURL(PACKAGING_INDEX).href);
    const specs = readProp(mod, 'COMPONENT_PACKAGE_SPECS');
    const buildManifest = readProp(mod, 'buildComponentPackageManifest');
    assert.ok(Array.isArray(specs));
    assert.equal(typeof buildManifest, 'function');
    if (typeof buildManifest !== 'function') return;

    const domainSpec = specs.find((s) => readProp(readProp(s, 'source'), 'type') === 'domain');
    const umbrellaSpec = specs.find((s) => readProp(readProp(s, 'source'), 'type') === 'umbrella');
    assert.ok(domainSpec);
    assert.ok(umbrellaSpec);

    const domainPkg: unknown = Reflect.apply(buildManifest, undefined, [
      domainSpec,
      '1.2.0',
      { registryUrl: 'https://npm.pkg.github.com', access: 'restricted' },
    ]);
    assert.equal(readProp(domainPkg, 'version'), '1.2.0');
    assert.ok(readProp(readProp(domainPkg, 'exports'), './*'));
    assert.equal(readProp(readProp(domainPkg, 'publishConfig'), 'registry'), 'https://npm.pkg.github.com');
    assert.equal(readProp(readProp(domainPkg, 'publishConfig'), 'access'), 'restricted');

    const umbrellaPkg: unknown = Reflect.apply(buildManifest, undefined, [umbrellaSpec, '1.2.0']);
    assert.ok(readProp(readProp(umbrellaPkg, 'exports'), './core'));
    assert.ok(readProp(readProp(umbrellaPkg, 'exports'), './components'));
    assert.equal(readProp(readProp(umbrellaPkg, 'publishConfig'), 'access'), 'public');
  });
});

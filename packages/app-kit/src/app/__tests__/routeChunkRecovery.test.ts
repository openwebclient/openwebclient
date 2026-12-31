import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CORE_ROUTE_SLICES,
  bindRouteLoaders,
  compileRoutes,
  type ResolvedViewEntry,
  type TieredViewRegistry,
} from '../../routing/index.ts';
import { isChunkLoadError, mountOpenClientShell, tryStaleChunkReload } from '@openwebclient/app-kit/app';

interface MockErrorElement {
  tagName: string;
  errorInfo?: { code?: string; retryable?: boolean };
  addEventListener(type: string, fn: (ev: Event) => void): void;
  dispatchRecovery(action: string): void;
  hasAttribute(name: string): boolean;
  remove(): void;
}

const createMockDocAndHost = () => {
  const children: MockErrorElement[] = [];
  const viewHostRaw = {
    children,
    setAttribute: () => {},
    appendChild: (el: MockErrorElement) => {
      children.push(el);
      return el;
    },
  };

  const createdErrors: MockErrorElement[] = [];
  const origDocument = globalThis.document;
  const mockDoc = {
    getElementById: () => viewHostRaw,
    querySelector: () => null,
    createElement: (tag: string) => {
      const listeners = new Map<string, Array<(ev: Event) => void>>();
      const el: MockErrorElement = {
        tagName: tag,
        addEventListener: (type, fn) => {
          const list = listeners.get(type) ?? [];
          list.push(fn);
          listeners.set(type, list);
        },
        dispatchRecovery: (action) => {
          const ev = new CustomEvent('sbc-error-recovery', { detail: { action } });
          for (const fn of listeners.get('sbc-error-recovery') ?? []) fn(ev);
        },
        hasAttribute: () => false,
        remove: () => {
          const idx = children.indexOf(el);
          if (idx >= 0) children.splice(idx, 1);
        },
      };

      if (tag === 'sbc-error-screen') createdErrors.push(el);
      return el;
    },
  };

  Object.defineProperty(globalThis, 'document', { value: mockDoc, configurable: true });
  return {
    createdErrors,
    restore: () => {
      Object.defineProperty(globalThis, 'document', { value: origDocument, configurable: true });
    },
  };
};

const createTestRoutes = (loadBrowse: () => Promise<ResolvedViewEntry>) => {
  const registry: TieredViewRegistry = {
    getCached: () => null,
    load: async (view) => (view === 'browse' ? loadBrowse() : { mount: () => {} }),
  };
  return bindRouteLoaders(compileRoutes(CORE_ROUTE_SLICES), registry);
};

describe('app-kit/app/routeChunkRecovery', () => {
  it('identifies stale dynamic-import chunk errors accurately', () => {
    const chunkErr = new Error('ChunkLoadError: Loading chunk 42 failed.');
    chunkErr.name = 'ChunkLoadError';
    assert.equal(isChunkLoadError(chunkErr), true);
    assert.equal(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: /assets/browse.js')), true);
    assert.equal(isChunkLoadError(new TypeError('Importing a module script failed.')), true);
    assert.equal(isChunkLoadError('Failed to fetch dynamically imported module: /x.js'), true);
    assert.equal(isChunkLoadError(new Error('Network timeout')), false);
    assert.equal(isChunkLoadError(null), false);
  });

  it('exercises default storage/reload guards, cooldown expiry, and storage failure fallback', () => {
    const store = new Map<string, string>();
    let reloads = 0;
    let nowMs = 10_000;
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } };

    assert.equal(tryStaleChunkReload('/home', { storage, reload: () => { reloads += 1; }, now: () => nowMs }), true);
    assert.equal(reloads, 1);
    nowMs += 31_000;
    assert.equal(tryStaleChunkReload('/home', { storage, reload: () => { reloads += 1; }, now: () => nowMs }), true);
    assert.equal(reloads, 2);

    assert.equal(
      tryStaleChunkReload('/err', {
        storage: { getItem: () => { throw new Error('quota'); }, setItem: () => {} },
        reload: () => { reloads += 1; },
      }),
      false,
    );
    assert.equal(tryStaleChunkReload('/default'), true);
  });

  it('performs a sessionStorage-guarded 1-shot reload on stale chunk error and falls back to <sbc-error-screen> on repeat within 30s', async () => {
    const { createdErrors, restore } = createMockDocAndHost();
    try {
      const store = new Map<string, string>();
      let reloadCount = 0;
      let nowMs = 100_000;
      let shouldFail = true;
      let mountedBrowse = 0;

      const routes = createTestRoutes(async () => {
        if (shouldFail) throw new TypeError('Failed to fetch dynamically imported module: /assets/browse-abc.js');
        return { mount: () => { mountedBrowse += 1; } };
      });

      const shell = mountOpenClientShell({
        routes,
        chunkRecovery: {
          storage: {
            getItem: (k) => store.get(k) ?? null,
            setItem: (k, v) => { store.set(k, v); },
          },
          reload: () => { reloadCount += 1; },
          now: () => nowMs,
        },
      });

      await shell.renderRoute({ view: 'browse', route: '/browse', ctx: {} });
      assert.equal(reloadCount, 1);
      assert.equal(createdErrors.length, 0);

      nowMs += 5_000;
      await shell.renderRoute({ view: 'browse', route: '/browse', ctx: {} });
      assert.equal(reloadCount, 1);
      assert.equal(createdErrors.length, 1);
      assert.equal(createdErrors[0]?.errorInfo?.code, 'ERR-NET-001');
      assert.equal(createdErrors[0]?.errorInfo?.retryable, true);

      shouldFail = false;
      createdErrors[0]?.dispatchRecovery('home');
      assert.equal(mountedBrowse, 0);
      createdErrors[0]?.dispatchRecovery('retry');
      await new Promise((r) => setTimeout(r, 10));
      assert.equal(mountedBrowse, 1);
      assert.equal(shell.getActiveView(), 'browse');

      shouldFail = true;
      await shell.renderRoute({ view: 'browse', route: '/browse', ctx: {} });
      assert.equal(shell.getActiveView(), null);
    } finally {
      restore();
    }
  });

  it('renders <sbc-error-screen> immediately without reloading on non-chunk route errors', async () => {
    const { createdErrors, restore } = createMockDocAndHost();
    try {
      let reloadCount = 0;
      const routes = createTestRoutes(async () => {
        throw new Error('Unexpected 500 from API');
      });

      const shell = mountOpenClientShell({
        routes,
        chunkRecovery: {
          storage: { getItem: () => null, setItem: () => {} },
          reload: () => { reloadCount += 1; },
        },
      });

      await shell.renderRoute({ view: 'browse', route: '/browse', ctx: {} });
      assert.equal(reloadCount, 0);
      assert.equal(createdErrors.length, 1);
      assert.equal(createdErrors[0]?.errorInfo?.code, 'ERR-NET-001');
    } finally {
      restore();
    }
  });
});

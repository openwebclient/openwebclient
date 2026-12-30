import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { ErrorScreenInfo } from '@openwebclient/ui-chrome';
import { MockElement, asDomDouble } from '../../../../../../tests/helpers/domTestHarness.ts';
import { syncPlayerDeepLink } from '../../../app/playerDeepLink.ts';
import { SAMPLE_ITEMS } from '../../catalog/index.ts';
import { classifyDeepLinkErrorCode } from '../deepLinkError.ts';

class HostDouble extends MockElement {
  appendChild(child: MockElement): MockElement {
    this.children.push(child);
    return child;
  }
}

describe('workbench/features/player/deepLinkError', () => {
  it('renders <sbc-error-screen> with ERR-ROUTE-404 instead of silent null when errorHost is provided', () => {
    const hostEl = new HostDouble('section');
    const prevDoc: unknown = Reflect.get(globalThis, 'document');
    Reflect.set(globalThis, 'document', { createElement: (tag: string) => new MockElement(tag) });
    let captured: ErrorScreenInfo | null = null;

    try {
      const res = syncPlayerDeepLink({
        path: '/player/missing-item',
        activeItems: SAMPLE_ITEMS,
        activePlayingItem: null,
        streamLoaded: false,
        errorHost: asDomDouble<HTMLElement>(hostEl),
        onDeepLinkError: (info) => { captured = info; },
        playItem: async () => {},
      });
      assert.equal(res, null);
      assert.ok(captured);
      assert.equal((captured as ErrorScreenInfo).code, 'ERR-ROUTE-404');
      assert.equal(hostEl.children.length, 1);
      assert.equal(hostEl.children[0]?.tagName, 'SBC-ERROR-SCREEN');
    } finally {
      if (prevDoc === undefined) Reflect.deleteProperty(globalThis, 'document');
      else Reflect.set(globalThis, 'document', prevDoc);
    }
  });

  it('renders <sbc-error-screen> with ERR-NET-001 or ERR-AUTH-001 when playItem rejects', async () => {
    const hostEl = new HostDouble('section');
    const prevDoc: unknown = Reflect.get(globalThis, 'document');
    Reflect.set(globalThis, 'document', { createElement: (tag: string) => new MockElement(tag) });
    let captured: ErrorScreenInfo | null = null;

    try {
      await syncPlayerDeepLink({
        path: '/player/scifi-007',
        activeItems: SAMPLE_ITEMS,
        activePlayingItem: null,
        streamLoaded: false,
        errorHost: asDomDouble<HTMLElement>(hostEl),
        onDeepLinkError: (info) => { captured = info; },
        playItem: async () => {
          const err = new Error('Unauthorized');
          Object.assign(err, { status: 401 });
          throw err;
        },
      });
      assert.ok(captured);
      assert.equal((captured as ErrorScreenInfo).code, 'ERR-AUTH-001');
      assert.equal(classifyDeepLinkErrorCode(new Error('ECONNREFUSED')), 'ERR-NET-001');
    } finally {
      if (prevDoc === undefined) Reflect.deleteProperty(globalThis, 'document');
      else Reflect.set(globalThis, 'document', prevDoc);
    }
  });
});

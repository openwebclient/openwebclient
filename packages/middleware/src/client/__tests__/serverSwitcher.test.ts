import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MIDDLEWARE_SERVER_SWITCH_EVENT,
  createServerSwitcher,
  type MiddlewareServerSwitchEventDetail,
} from '../serverSwitcher.ts';

describe('middleware/client/serverSwitcher', () => {
  it('switches active server profiles and emits subscriber and DOM events', () => {
    const eventTarget = new EventTarget();
    const domEvents: unknown[] = [];
    eventTarget.addEventListener(MIDDLEWARE_SERVER_SWITCH_EVENT, (ev) => {
      if (ev instanceof CustomEvent) {
        domEvents.push(ev.detail);
      }
    });

    const switcher = createServerSwitcher({
      pageOrigin: 'https://openwebclient-workbench.web.app',
      eventTarget,
      initialServers: [
        {
          id: 'demo',
          name: 'Demo Public',
          targetUrl: 'https://demo.example.invalid',
          mode: 'direct',
          flavor: 'ott',
        },
        {
          id: 'home-lan',
          name: 'Living Room Jellyfin',
          targetUrl: `http://${[192, 168, 1, 20].join('.')}:8096`,
          gatewayUrl: 'https://bridge.example.invalid',
          mode: 'direct',
          flavor: 'jellyfin',
        },
      ],
    });

    assert.equal(switcher.getActive()?.id, 'demo');

    const seen: MiddlewareServerSwitchEventDetail[] = [];
    const unsubscribe = switcher.subscribe((d) => seen.push(d));

    const switched = switcher.switchServer('home-lan');
    assert.ok(switched);
    assert.equal(switched.current.id, 'home-lan');
    assert.equal(switched.current.mode, 'gateway');
    assert.equal(switched.negotiation.mixedContentBlocked, true);
    assert.equal(seen.length, 1);
    assert.equal(domEvents.length, 1);

    unsubscribe();
    switcher.upsert({
      id: 'studio',
      name: 'Studio Jellyfin',
      targetUrl: 'https://studio.example.invalid',
      mode: 'direct',
      flavor: 'jellyfin',
    });
    switcher.switchServer('studio');
    assert.equal(seen.length, 1);
    assert.equal(switcher.getActive()?.id, 'studio');
    assert.equal(switcher.remove('home-lan'), true);
    assert.equal(switcher.list().length, 2);
  });
});

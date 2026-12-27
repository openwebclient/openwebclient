import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createPalNonceAdapter } from '#src/palNonce';

describe('createPalNonceAdapter', () => {
  it('delegates lifecycle signals to injected PAL SDK and falls back cleanly when SDK is absent', async () => {
    const bus = createEventBus();
    const emitted: unknown[] = [];
    bus.on('ads:pal-nonce', (d) => emitted.push(d));

    const signals: unknown[][] = [];
    const mockSdk = {
      ConsentSettings: class { [key: string]: unknown; },
      NonceRequest: class { [key: string]: unknown; },
      NonceLoader: class {
        async loadNonceManager(req: Record<string, unknown>) {
          signals.push(['load', req['descriptionUrl'], req['videoWidth']]);
          return {
            getNonce: () => 'pal-sdk-nonce-123',
            sendPlaybackStart: () => { signals.push(['start']); },
            sendPlaybackEnd: () => { signals.push(['end']); },
            sendAdClick: () => { signals.push(['click']); },
            sendTouch: (e: unknown) => { signals.push(['touch', e]); },
          };
        }
      },
    };

    const sdkAdapter = createPalNonceAdapter({ palSdk: mockSdk, eventBus: bus });
    const res = await sdkAdapter.generateNonce({
      descriptionUrl: 'https://openclient.example/watch/1',
      adWillAutoPlay: true,
      videoWidth: 1920,
      videoHeight: 1080,
    });
    assert.deepEqual(res, { nonce: 'pal-sdk-nonce-123', sdkBacked: true });
    assert.equal(sdkAdapter.getLastNonce(), 'pal-sdk-nonce-123');

    sdkAdapter.sendPlaybackStart();
    sdkAdapter.sendAdClick();
    sdkAdapter.sendTouch({ x: 10 });
    sdkAdapter.sendPlaybackEnd();
    assert.equal(signals.length, 5);

    const fallbackAdapter = createPalNonceAdapter({ palSdk: null, eventBus: bus });
    const fb = await fallbackAdapter.generateNonce({ descriptionUrl: 'https://openclient.example' });
    assert.equal(fb.sdkBacked, false);
    assert.ok(fb.nonce.startsWith('pal-fallback-'));
    assert.equal(emitted.length, 2);

    const defaultFallback = createPalNonceAdapter();
    const resFallback = await defaultFallback.generateNonce({ descriptionUrl: 'https://watch.example.test' });
    assert.equal(resFallback.sdkBacked, false);
    assert.ok(resFallback.nonce.startsWith('pal-fallback-'));
  });
});

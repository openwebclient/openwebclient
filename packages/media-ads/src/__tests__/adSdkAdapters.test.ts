import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createImaSdkAdapter,
  createOmidViewabilityAdapter,
  createTruexAdAdapter,
} from '#src/adSdkAdapters';

describe('createImaSdkAdapter, createOmidViewabilityAdapter & createTruexAdAdapter', () => {
  it('handles SDK-backed and clean-room fallback paths for IMA, OMID, and TrueX', async () => {
    const imaCalls: unknown[] = [];
    const ima = createImaSdkAdapter({
      adsLoader: {
        requestAds: (req) => { imaCalls.push(req); },
        destroy: () => { imaCalls.push('destroyed'); },
      },
    });
    assert.equal(ima.mode, 'google-ima');
    assert.equal(ima.requestAdTag('   ').requested, false);
    assert.deepEqual(ima.requestAdTag('https://ads.example/tag', { width: 1920, height: 1080 }), {
      requested: true,
      mode: 'google-ima',
    });
    ima.destroy();
    assert.equal(imaCalls.length, 2);

    const imaFallback = createImaSdkAdapter();
    assert.equal(imaFallback.mode, 'clean-room-fallback');
    assert.equal(imaFallback.requestAdTag('https://ads.example/tag').mode, 'clean-room-fallback');
    assert.equal(imaFallback.requestAdTag('').requested, false);
    imaFallback.destroy();

    const omidLog: unknown[][] = [];
    const omid = createOmidViewabilityAdapter({
      client: {
        startSession: (c) => { omidLog.push(['start', c.partnerName]); },
        recordImpression: () => { omidLog.push(['imp']); },
        recordQuartile: (q) => { omidLog.push(['q', q]); },
        finishSession: () => { omidLog.push(['finish']); },
      },
    });
    omid.impression();
    omid.quartile('start');
    omid.finish();
    assert.equal(omid.getEvents().length, 0);

    omid.start('https://watch.example/1');
    assert.equal(omid.active, true);
    omid.impression();
    omid.quartile('midpoint');
    omid.finish();
    assert.equal(omid.active, false);
    assert.deepEqual(omid.getEvents(), ['session:start', 'impression', 'quartile:midpoint', 'session:finish']);
    assert.equal(omidLog.length, 4);

    const omidFallback = createOmidViewabilityAdapter();
    omidFallback.start('https://watch.example/1');
    omidFallback.impression();
    omidFallback.quartile('midpoint');
    omidFallback.finish();
    assert.deepEqual(omidFallback.getEvents(), ['session:start', 'impression', 'quartile:midpoint', 'session:finish']);

    const truexEmpty = createTruexAdAdapter();
    assert.equal(truexEmpty.available, false);
    assert.deepEqual(await truexEmpty.offerInteractiveOptIn('https://truex.example'), {
      optedIn: false,
      skipLinearPod: false,
    });

    const truex = createTruexAdAdapter({
      client: {
        async requestInteractiveAd() {
          return { optedIn: true, earnedCredit: true };
        },
      },
    });
    assert.equal(truex.available, true);
    assert.deepEqual(await truex.offerInteractiveOptIn('https://truex.example/cfg', 'u-1'), {
      optedIn: true,
      skipLinearPod: true,
    });
  });
});

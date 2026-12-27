import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createPluginRegistry } from '@openwebclient/core/pluginRegistry';
import { createPlaybackEngine } from '#src/playback/createPlaybackEngine';
import { createPlayerAnalyticsPlugin } from '#src/plugins/createPlayerAnalyticsPlugin';

describe('createPlayerAnalyticsPlugin', () => {
  it('throws TypeError when track callback is missing and tracks playback/ads/drm events', () => {
    assert.throws(() => Reflect.apply(createPlayerAnalyticsPlugin, undefined, [{}]), TypeError);

    const eventBus = createEventBus();
    const registry = createPluginRegistry({ eventBus });
    const analyticsEvents: Array<{ eventName: string; payload: unknown }> = [];
    const analytics = createPlayerAnalyticsPlugin({
      track: (eventName, payload) => analyticsEvents.push({ eventName, payload }),
    });
    registry.register(analytics);

    const engine = createPlaybackEngine({ eventBus });
    engine.load({
      id: 'ep-99',
      title: 'Unified Flow',
      durationSec: 1200,
      skipSegments: [{ label: 'Intro', startSec: 10, endSec: 60 }],
    });
    engine.seek(25);
    engine.skipActiveSegment();
    engine.pause();
    engine.play();
    engine.sendHeartbeat();
    engine.complete();
    eventBus.emit('ads:impression', { adId: 'ad-1' });
    eventBus.emit('drm:license-updated', { keySystem: 'com.widevine.alpha' });

    const trackedNames = analyticsEvents.map((e) => e.eventName);
    assert.ok(trackedNames.includes('playback:loaded'));
    assert.ok(trackedNames.includes('playback:skip'));
    assert.ok(trackedNames.includes('playback:pause'));
    assert.ok(trackedNames.includes('playback:play'));
    assert.ok(trackedNames.includes('playback:heartbeat'));
    assert.ok(trackedNames.includes('playback:ended'));
    assert.ok(trackedNames.includes('ads:impression'));
    assert.ok(trackedNames.includes('drm:license-updated'));
    registry.destroyAll();
  });
});

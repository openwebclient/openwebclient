import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '#core/eventBus';
import {
  createAccessibilityAnnouncer,
  createTelemetryPipeline,
} from '#core/telemetry/analytics';

describe('createTelemetryPipeline & createAccessibilityAnnouncer', () => {
  let eventBus: ReturnType<typeof createEventBus>;
  let sinkEvents: unknown[];
  let sut: ReturnType<typeof createTelemetryPipeline>;

  beforeEach(() => {
    eventBus = createEventBus();
    sinkEvents = [];
    sut = createTelemetryPipeline({
      deviceContext: { targetId: 'tizen-tv', clientClass: 'smart-tv' },
      sessionId: 'sess-test',
      initialContext: { backendId: 'jellyfin' },
      sinks: [
        (ev) => sinkEvents.push(ev),
        () => {
          throw new Error('sink outage');
        },
      ],
      eventBus,
    });
  });

  it('should enrich envelopes with sessionId + context, isolate failing sinks, and flush', () => {
    sut.setContext({ activeProfileId: 'p-1' });
    const env = sut.track('catalog:search', { query: 'space' });

    assert.equal(env.sessionId, 'sess-test');
    assert.equal(env.targetId, 'tizen-tv');
    assert.equal(env.properties['backendId'], 'jellyfin');
    assert.equal(env.properties['activeProfileId'], 'p-1');
    assert.equal(env.properties['query'], 'space');
    assert.equal(sinkEvents.length, 1);

    const flushed = sut.flush();
    assert.equal(flushed.length, 1);
    assert.equal(sut.getEvents().length, 0);
  });

  it('should enforce bounded ring-buffer memory ceiling on createTelemetryPipeline', () => {
    const pipe = createTelemetryPipeline({ maxQueueSize: 5 });
    for (let i = 0; i < 12; i += 1) {
      pipe.track(`evt:${i}`);
    }
    assert.equal(pipe.getEvents().length, 5);
    assert.equal(pipe.getEvents()[0]?.eventName, 'evt:7');
    assert.equal(pipe.getDroppedCount?.(), 7);
  });

  it('should announce non-empty a11y messages via TTS adapter and eventBus', () => {
    const ttsCalls: Array<{ text: string; politeness: string }> = [];
    const busCalls: unknown[] = [];
    eventBus.on('a11y:announce', (ev) => busCalls.push(ev));
    const announcer = createAccessibilityAnnouncer({
      ttsAdapter: (text, politeness) => ttsCalls.push({ text, politeness }),
      eventBus,
    });

    announcer.announce('   ');
    announcer.announce('Playing Episode 1', { politeness: 'assertive' });

    assert.deepEqual(ttsCalls, [{ text: 'Playing Episode 1', politeness: 'assertive' }]);
    assert.deepEqual(busCalls, [{ text: 'Playing Episode 1', politeness: 'assertive' }]);
  });
});

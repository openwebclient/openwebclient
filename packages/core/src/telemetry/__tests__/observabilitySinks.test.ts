import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createConsentManager } from '#core/consentManager';
import { createObservabilitySinks } from '#core/telemetry/observabilitySinks';

describe('createObservabilitySinks', () => {
  it('should gate analytics sinks behind ConsentManager while keeping Sentry crash reporting active', () => {
    const consent = createConsentManager();
    consent.setCategoryConsent('analytics', false);

    const calls: string[] = [];
    const sinks = createObservabilitySinks({
      consentManager: consent,
      sentry: {
        captureException: () => calls.push('sentry:err'),
        addBreadcrumb: () => calls.push('sentry:crumb'),
      },
      datadogRum: {
        addAction: () => calls.push('dd:action'),
        addError: () => calls.push('dd:err'),
      },
      muxData: { emit: () => calls.push('mux:emit') },
      segment: {
        track: () => calls.push('seg:track'),
        identify: () => calls.push('seg:identify'),
      },
    });

    sinks.telemetrySink({
      eventName: 'playback:start',
      timestamp: 1,
      sessionId: 's1',
      targetId: 'web',
      clientClass: 'browser',
      context: {},
      properties: {},
    });
    sinks.identifyUser('user-1', { plan: 'pro' });
    sinks.captureError(new Error('boom'), { route: '/watch/1' });
    assert.deepEqual(calls, ['sentry:err']);

    consent.setCategoryConsent('analytics', true);
    sinks.telemetrySink({
      eventName: 'playback:start',
      timestamp: 2,
      sessionId: 's1',
      targetId: 'web',
      clientClass: 'browser',
      context: {},
      properties: {},
    });
    sinks.identifyUser('user-1', { plan: 'pro' });
    assert.ok(calls.includes('dd:action'));
    assert.ok(calls.includes('mux:emit'));
    assert.ok(calls.includes('seg:track'));
    assert.ok(calls.includes('seg:identify'));
    assert.ok(calls.includes('sentry:crumb'));
  });
});

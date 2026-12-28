import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createJsonHttpClient } from '@openwebclient/backend-contract/httpClient';
import { createJellyfinPlayStateReporter } from '#jellyfin/streaming/playState';

describe('createJellyfinPlayStateReporter', () => {
  it('should post PlayState start, progress, and stopped payloads with PositionTicks and PlaySessionId', async () => {
    const sent: Array<{ path: string; body: Record<string, unknown> }> = [];
    const request = createJsonHttpClient({
      origin: 'https://jf.example.invalid',
      fetchImpl: async (url, init) => {
        const parsed = new URL(url);
        const body = init?.body ? JSON.parse(init.body) as Record<string, unknown> : {};
        sent.push({ path: parsed.pathname, body });
        return { ok: true, status: 204, headers: { get: () => null }, json: async () => null };
      },
    });

    const reporter = createJellyfinPlayStateReporter(request);
    await reporter.reportPlaybackStart({
      itemId: 'mov-1',
      mediaSourceId: 'ms-1',
      playSessionId: 'ps-100',
      positionSec: 12.5,
      playMethod: 'DirectPlay',
      audioStreamIndex: 1,
      subtitleStreamIndex: 2,
    });
    await reporter.reportPlaybackProgress({
      itemId: 'mov-1',
      playSessionId: 'ps-100',
      positionSec: 45,
      state: 'paused',
      eventName: 'Pause',
      volumeLevel: 80,
    });
    await reporter.reportPlaybackStopped({
      itemId: 'mov-1',
      playSessionId: 'ps-100',
      positionSec: 90,
    });

    assert.equal(sent[0]?.path, '/Sessions/Playing');
    assert.equal(sent[0]?.body['PositionTicks'], 125_000_000);
    assert.equal(sent[0]?.body['PlaySessionId'], 'ps-100');
    assert.equal(sent[0]?.body['PlayMethod'], 'DirectPlay');

    assert.equal(sent[1]?.path, '/Sessions/Playing/Progress');
    assert.equal(sent[1]?.body['PositionTicks'], 450_000_000);
    assert.equal(sent[1]?.body['IsPaused'], true);
    assert.equal(sent[1]?.body['EventName'], 'Pause');

    assert.equal(sent[2]?.path, '/Sessions/Playing/Stopped');
    assert.equal(sent[2]?.body['PositionTicks'], 900_000_000);
  });
});

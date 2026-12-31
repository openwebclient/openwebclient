import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createSubtitleFallbackResolver,
  fetchSubtitleWithFallback,
} from '@openwebclient/playback-core';

describe('fetchSubtitleWithFallback', () => {
  it('falls back from failed/timed-out .vtt to .srt/.ass and reports fallback-active', async () => {
    const calls: string[] = [];
    const res = await fetchSubtitleWithFallback({
      fallbackUrls: ['https://jf.local/Stream.vtt', 'https://jf.local/Stream.srt'],
      timeoutMs: 2500,
      fetcher: async (url) => {
        calls.push(url);
        if (url.endsWith('.vtt')) throw new Error('HTTP 500');
        return '1\n00:00:01,000 --> 00:00:03,000\nFallback cue';
      },
    });

    assert.equal(res.state, 'fallback-active');
    assert.equal(res.usedFallback, true);
    assert.equal(res.action, null);
    assert.equal(res.resolvedUrl, 'https://jf.local/Stream.srt');
    assert.deepEqual(calls, ['https://jf.local/Stream.vtt', 'https://jf.local/Stream.srt']);
  });

  it('returns bitmap-burnin-required with transcode-burn-in action for bitmap codecs', async () => {
    const resolver = createSubtitleFallbackResolver();
    const res = await resolver.resolveSubtitleTrack({
      id: 'sub-pgs',
      language: 'ja',
      label: 'Japanese PGS',
      codec: 'pgssub',
      format: 'vtt',
      fallbackUrls: [],
      requiresServerBurnIn: true,
    });

    assert.equal(res.state, 'bitmap-burnin-required');
    assert.equal(res.action, 'transcode-burn-in');
    assert.equal(res.payload, null);
  });

  it('returns extraction-failed with retry action when all fallbackUrls fail', async () => {
    const res = await fetchSubtitleWithFallback({
      fallbackUrls: ['https://jf.local/Stream.vtt', 'https://jf.local/Stream.ass'],
      fetcher: async () => null,
    });

    assert.equal(res.state, 'extraction-failed');
    assert.equal(res.action, 'retry');
    assert.equal(res.attemptedUrls.length, 2);
  });
});

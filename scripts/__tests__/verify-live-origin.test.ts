import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseArgs, pollVersionManifest } from '../verify-live-origin.ts';

describe('verify-live-origin', () => {
  it('parses CLI flags with composition-root defaults', () => {
    const parsed = parseArgs(['--url', 'https://example.com/', '--attempts', '3', '--interval-ms', '50'], 'sha-default');
    assert.deepEqual(parsed, {
      url: 'https://example.com',
      expectedSha: 'sha-default',
      attempts: 3,
      intervalMs: 50,
    });
  });

  it('polls version.json until expectedSha matches and rejects on mismatch', async () => {
    let calls = 0;
    const sha = await pollVersionManifest(
      { url: 'https://example.com', expectedSha: 'abc1234', attempts: 2, intervalMs: 1 },
      (async () => {
        calls += 1;
        return new Response(JSON.stringify({ commitSha: calls === 1 ? 'stale00' : 'abc1234' }), { status: 200 });
      }) as typeof fetch,
      async () => {},
    );
    assert.equal(sha, 'abc1234');
    assert.equal(calls, 2);

    await assert.rejects(
      () =>
        pollVersionManifest(
          { url: 'https://example.com', expectedSha: 'want999', attempts: 1, intervalMs: 1 },
          (async () => new Response(JSON.stringify({ commitSha: 'other11' }), { status: 200 })) as typeof fetch,
          async () => {},
        ),
      /SHA mismatch/,
    );
  });
});

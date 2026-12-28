import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runBridgeCli } from '../runBridgeCli.ts';

describe('middleware/cli/runBridgeCli', () => {
  it('prints usage on --help and returns exit code 2 on invalid args', async () => {
    const out: string[] = [];
    const err: string[] = [];

    const helpCode = await runBridgeCli(['--help'], {
      stdout: (l) => out.push(l),
      stderr: (l) => err.push(l),
    });
    assert.equal(helpCode, 0);
    assert.match(out.join('\n'), /openclient-bridge/);

    const badCode = await runBridgeCli(['--unknown'], {
      stdout: (l) => out.push(l),
      stderr: (l) => err.push(l),
    });
    assert.equal(badCode, 2);
    assert.ok(err.length > 0);
  });

  it('executes --health probe and starts/stops ephemeral gateway cleanly', async () => {
    const out: string[] = [];
    const healthOk = await runBridgeCli(['--health', '--port', '8787'], {
      stdout: (l) => out.push(l),
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        text: async () => '{"ok":true}',
      }),
    });
    assert.equal(healthOk, 0);
    assert.equal(out[0], '{"ok":true}');

    const banner: string[] = [];
    const startCode = await runBridgeCli(
      ['--target', 'http://127.0.0.1:8096', '--port', '0', '--host', '127.0.0.1'],
      {
        stdout: (l) => banner.push(l),
        waitForSignal: false,
      },
    );
    assert.equal(startCode, 0);
    assert.match(banner[0] ?? '', /openclient-bridge listening on http:\/\/127\.0\.0\.1:\d+ -> http:\/\/127\.0\.0\.1:8096/);
  });
});

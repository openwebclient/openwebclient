import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseBridgeArgs } from '../parseArgs.ts';

describe('middleware/cli/parseArgs', () => {
  it('parses flags and OPENCLIENT_BRIDGE_* environment fallbacks', () => {
    const parsed = parseBridgeArgs(
      [
        '--target',
        'http://127.0.0.1:8096/',
        '--port=8788',
        '--allow-origin',
        'https://app.example.invalid,https://tv.example.invalid',
        '--token-header',
        'X-Custom-Token',
      ],
      {},
    );
    assert.equal(parsed.ok, true);
    if (parsed.ok) {
      assert.equal(parsed.options.targetOrigin, 'http://127.0.0.1:8096');
      assert.equal(parsed.options.port, 8788);
      assert.deepEqual(parsed.options.allowedOrigins, [
        'https://app.example.invalid',
        'https://tv.example.invalid',
      ]);
      assert.equal(parsed.options.tokenHeader, 'X-Custom-Token');
    }

    const fromEnv = parseBridgeArgs([], {
      OPENCLIENT_BRIDGE_TARGET: 'http://127.0.0.1:8096',
      OPENCLIENT_BRIDGE_PORT: '9000',
      OPENCLIENT_BRIDGE_ALLOW_ORIGIN: 'https://env.example.invalid',
    });
    assert.equal(fromEnv.ok, true);
    if (fromEnv.ok) {
      assert.equal(fromEnv.options.port, 9000);
      assert.deepEqual(fromEnv.options.allowedOrigins, ['https://env.example.invalid']);
    }
  });

  it('rejects missing target, invalid ports, and unknown flags', () => {
    assert.equal(parseBridgeArgs([]).ok, false);
    assert.equal(parseBridgeArgs(['--target', 'http://127.0.0.1:8096', '--port', '99999']).ok, false);
    assert.equal(parseBridgeArgs(['--target', 'http://127.0.0.1:8096', '--bogus']).ok, false);
    assert.equal(parseBridgeArgs(['--help']).ok, true);
    assert.equal(parseBridgeArgs(['--health']).ok, true);
  });
});

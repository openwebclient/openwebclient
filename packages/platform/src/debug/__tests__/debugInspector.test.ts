import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEBUG_SLICE_KEY,
  installDebugInspector,
  isDebugSliceKey,
  redactSensitiveValue,
} from '../index.ts';

describe('DEBUG_SLICE_KEY', () => {
  it('freezes slice keys and validates values via isDebugSliceKey', () => {
    assert.equal(Object.isFrozen(DEBUG_SLICE_KEY), true);
    assert.equal(isDebugSliceKey(DEBUG_SLICE_KEY.APP), true);
    assert.equal(isDebugSliceKey(DEBUG_SLICE_KEY.DEVICE), true);
    assert.equal(isDebugSliceKey('unknown'), false);
    assert.equal(isDebugSliceKey(123), false);
  });
});

describe('redactSensitiveValue', () => {
  it('redacts built-in and extra sensitive keys case-insensitively across nested structures', () => {
    const payload = {
      title: 'Big Buck Bunny',
      accessToken: 'tok-123',
      RefreshToken: 'ref-456',
      clientSecret: 'sec-789',
      password: 'pw',
      passwd: 'pw2',
      Authorization: 'Bearer xyz',
      auth: { user: 'alice', nested: 'ok' },
      sessionCookie: 'sid=abc',
      apiKey: 'ak-1',
      api_key: 'ak-2',
      'x-api-key': 'ak-3',
      credentials: { user: 'u' },
      private_key: '-----BEGIN KEY-----',
      sessionId: 'sess-1',
      drm: { widevine: 'https://license.example.com' },
      kmsKeyId: 'kms-99',
      bearerToken: 'bt-1',
      customPin: '1234',
      items: [{ secretCode: 's1', label: 'ok' }],
      metaMap: new Map<string, unknown>([
        ['token', 'map-secret'],
        ['region', 'us-east-1'],
      ]),
      tags: new Set(['hdr', '4k']),
    };

    const redacted = redactSensitiveValue(payload, ['customPin']);
    assert.ok(redacted && typeof redacted === 'object');
    assert.equal(Reflect.get(redacted, 'title'), 'Big Buck Bunny');
    for (const key of [
      'accessToken',
      'RefreshToken',
      'clientSecret',
      'password',
      'passwd',
      'Authorization',
      'auth',
      'sessionCookie',
      'apiKey',
      'api_key',
      'x-api-key',
      'credentials',
      'private_key',
      'sessionId',
      'drm',
      'kmsKeyId',
      'bearerToken',
      'customPin',
    ]) {
      assert.equal(Reflect.get(redacted, key), '[REDACTED]', `expected ${key} to be redacted`);
    }

    const items = Reflect.get(redacted, 'items');
    assert.ok(Array.isArray(items));
    assert.equal(Reflect.get(items[0], 'secretCode'), '[REDACTED]');
    assert.equal(Reflect.get(items[0], 'label'), 'ok');

    const metaMap = Reflect.get(redacted, 'metaMap');
    assert.equal(Reflect.get(metaMap, 'token'), '[REDACTED]');
    assert.equal(Reflect.get(metaMap, 'region'), 'us-east-1');
    assert.deepEqual(Reflect.get(redacted, 'tags'), ['hdr', '4k']);
  });

  it('handles circular references, shared sibling DAG references, and depth limits safely', () => {
    const shared = { ok: 1 };
    const cyclic: Record<string, unknown> = { name: 'root', left: shared, right: shared };
    cyclic['self'] = cyclic;
    const arr: unknown[] = [1];
    arr.push(arr);
    cyclic['arr'] = arr;

    const redacted = redactSensitiveValue(cyclic);
    assert.ok(redacted && typeof redacted === 'object');
    assert.equal(Reflect.get(redacted, 'self'), '[Circular]');
    assert.deepEqual(Reflect.get(redacted, 'left'), { ok: 1 });
    assert.deepEqual(Reflect.get(redacted, 'right'), { ok: 1 });
    const clonedArr = Reflect.get(redacted, 'arr');
    assert.ok(Array.isArray(clonedArr));
    assert.equal(clonedArr[0], 1);
    assert.equal(clonedArr[1], '[Circular]');

    let deep: Record<string, unknown> = { leaf: 'end' };
    for (let i = 0; i < 16; i += 1) {
      deep = { child: deep };
    }
    const bounded = redactSensitiveValue(deep);
    let cursor: unknown = bounded;
    for (let i = 0; i < 13; i += 1) {
      assert.ok(cursor && typeof cursor === 'object');
      cursor = Reflect.get(cursor, 'child');
    }
    assert.equal(cursor, '[MaxDepth]');
  });

  it('freezes cloned snapshots and handles Date, RegExp, Error, and functions', () => {
    const live = { nested: { count: 1 }, list: [1, 2], fn: () => 42 };
    const snapshot = redactSensitiveValue(live);
    assert.ok(snapshot && typeof snapshot === 'object');
    assert.equal(Object.isFrozen(snapshot), true);
    const nested = Reflect.get(snapshot, 'nested');
    assert.equal(Object.isFrozen(nested), true);
    assert.equal(Reflect.get(snapshot, 'fn'), '[Function]');

    if (nested && typeof nested === 'object') {
      assert.equal(Reflect.set(nested, 'count', 999), false);
      assert.throws(() => {
        Object.assign(nested, { count: 999 });
      }, TypeError);
      assert.equal(Reflect.get(nested, 'count'), 1);
    }
    assert.equal(live.nested.count, 1);

    const special = redactSensitiveValue({
      when: new Date('2026-01-01T00:00:00.000Z'),
      pattern: /abc/i,
      err: new Error('boom'),
    });
    assert.ok(special && typeof special === 'object');
    assert.equal(Reflect.get(special, 'when'), '2026-01-01T00:00:00.000Z');
    assert.equal(Reflect.get(special, 'pattern'), '/abc/i');
    assert.deepEqual(Reflect.get(special, 'err'), { name: 'Error', message: 'boom' });
  });
});

describe('installDebugInspector', () => {
  it('installs lazily, returns frozen redacted state/slices, and sorts help()', () => {
    const host: Record<string, unknown> = {};
    let storeReads = 0;
    let playerReads = 0;
    const liveStore = {
      playback: { positionSec: 42, drmLicense: 'https://drm.example.com' },
      auth: { token: 'secret-token' },
    };

    const handle = installDebugInspector({
      appName: 'OpenWebClient',
      version: '1.2.3',
      commitSha: 'abc1234',
      runtimeGlobal: host,
      getStoreState: () => {
        storeReads += 1;
        return liveStore;
      },
      getPlayerState: () => {
        playerReads += 1;
        return { bitrateKbps: 8000, bearer: 'b-1' };
      },
      getDeviceState: () => ({ id: 'tizen-2024', clientClass: 'smart-tv' }),
      getFlagsState: () => ({ hdr: true, apiKey: 'flag-secret' }),
    });

    assert.ok(handle.api);
    assert.equal(host['__OPENCLIENT_DEBUG__'], handle.api);
    assert.equal(Object.isFrozen(handle.api), true);
    assert.equal(handle.api.version, '1.0');
    assert.equal(storeReads, 0);
    assert.equal(playerReads, 0);

    assert.deepEqual(handle.api.getAppInfo(), {
      appName: 'OpenWebClient',
      version: '1.2.3',
      commitSha: 'abc1234',
      inspectorVersion: '1.0',
    });
    assert.equal(storeReads, 0);

    const playbackSlice = handle.api.getSlice('playback');
    assert.deepEqual(playbackSlice, { positionSec: 42, drmLicense: '[REDACTED]' });
    assert.equal(Object.isFrozen(playbackSlice), true);
    assert.equal(handle.api.getSlice('auth'), '[REDACTED]');
    assert.equal(handle.api.getSlice('missing'), undefined);
    assert.deepEqual(handle.api.getSlice('player'), { bitrateKbps: 8000, bearer: '[REDACTED]' });

    const appState = handle.api.getAppState();
    assert.ok(appState && typeof appState === 'object');
    assert.equal(Object.isFrozen(appState), true);
    assert.deepEqual(Reflect.get(appState, 'flags'), { hdr: true, apiKey: '[REDACTED]' });
    assert.deepEqual(Reflect.get(appState, 'device'), { id: 'tizen-2024', clientClass: 'smart-tv' });

    const help = handle.api.help();
    assert.equal(Object.isFrozen(help), true);
    const methods = help.map((entry) => entry.method);
    const sorted = [...methods].sort((a, b) => a.localeCompare(b));
    assert.deepEqual(methods, sorted);
    assert.ok(methods.includes('getStore'));
    assert.ok(methods.includes('dispatch'));
  });

  it('disables dispatch, subscribe, and recentActions by default', () => {
    const host: Record<string, unknown> = {};
    let dispatched = 0;
    let subscribed = 0;
    const handle = installDebugInspector({
      runtimeGlobal: host,
      dispatch: () => {
        dispatched += 1;
      },
      subscribe: () => {
        subscribed += 1;
        return () => {};
      },
    });
    assert.ok(handle.api);

    assert.throws(() => handle.api?.dispatch({ type: 'PLAY' }), {
      message: 'Mutations disabled: enable allowMutations or ?debug=1',
    });
    assert.equal(dispatched, 0);

    const unsub = handle.api.subscribe(() => {});
    assert.equal(subscribed, 0);
    unsub();

    handle.recordAction({ type: 'IGNORED' });
    assert.deepEqual(handle.api.recentActions(), []);
    assert.equal(Object.isFrozen(handle.api.recentActions()), true);
  });

  it('supports opt-in mutations, bounded ring buffer eviction, constrained defaults, and subscribe', () => {
    const host: Record<string, unknown> = {};
    const received: unknown[] = [];
    let emitUpdate: ((snapshot: unknown) => void) | undefined;

    const handle = installDebugInspector({
      runtimeGlobal: host,
      allowMutations: true,
      maxActionHistory: 3,
      dispatch: (action) => ({ ok: true, action }),
      subscribe: (listener) => {
        emitUpdate = listener;
        return () => {
          emitUpdate = undefined;
        };
      },
    });
    assert.ok(handle.api);

    const unsub = handle.api.subscribe((snap) => received.push(snap));
    emitUpdate?.({ volume: 0.7, token: 'hide-me' });
    assert.deepEqual(received, [{ volume: 0.7, token: '[REDACTED]' }]);
    assert.equal(Object.isFrozen(received[0]), true);

    handle.api.dispatch({ type: 'A1', secret: 's1' });
    handle.api.dispatch({ type: 'A2' });
    handle.api.dispatch({ type: 'A3' });
    handle.api.dispatch({ type: 'A4' });

    const all = handle.api.recentActions();
    assert.equal(Object.isFrozen(all), true);
    assert.deepEqual(all, [{ type: 'A2' }, { type: 'A3' }, { type: 'A4' }]);
    assert.deepEqual(handle.api.recentActions(2), [{ type: 'A3' }, { type: 'A4' }]);
    assert.deepEqual(handle.api.recentActions(0), []);

    unsub();
    emitUpdate?.({ volume: 0.9 });
    assert.equal(received.length, 1);

    const constrained = installDebugInspector({
      runtimeGlobal: {},
      allowMutations: true,
      constrained: true,
    });
    constrained.recordAction({ type: 'TV_KEY' });
    assert.deepEqual(constrained.api?.recentActions(), []);

    const unboundedAttempt = installDebugInspector({
      runtimeGlobal: {},
      allowMutations: true,
      maxActionHistory: Number.POSITIVE_INFINITY,
    });
    for (let i = 0; i < 520; i += 1) {
      unboundedAttempt.recordAction({ index: i });
    }
    const capped = unboundedAttempt.api?.recentActions() ?? [];
    assert.equal(capped.length, 500);
    assert.deepEqual(capped[0], { index: 20 });
  });

  it('handles SSR runtimeGlobal: null, enabled: false, custom globalKey, and safe uninstall()', () => {
    const ssr = installDebugInspector({ runtimeGlobal: null });
    assert.equal(ssr.api, null);
    ssr.recordAction({ type: 'NOOP' });
    ssr.uninstall();

    const host: Record<string, unknown> = {};
    const disabled = installDebugInspector({ enabled: false, runtimeGlobal: host });
    assert.equal(disabled.api, null);
    assert.equal(host['__OPENCLIENT_DEBUG__'], undefined);

    const first = installDebugInspector({ runtimeGlobal: host, globalKey: '__CUSTOM_DEBUG__' });
    assert.equal(host['__CUSTOM_DEBUG__'], first.api);

    const replacement = { custom: true };
    host['__CUSTOM_DEBUG__'] = replacement;
    first.uninstall();
    assert.equal(host['__CUSTOM_DEBUG__'], replacement);

    const second = installDebugInspector({ runtimeGlobal: host });
    assert.equal(host['__OPENCLIENT_DEBUG__'], second.api);
    second.uninstall();
    assert.equal(host['__OPENCLIENT_DEBUG__'], undefined);
  });
});

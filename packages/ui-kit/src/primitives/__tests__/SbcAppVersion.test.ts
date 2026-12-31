import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { SbcAppVersion, VERSION_CHECK_STATUS, isVersionCheckStatus } from '../SbcAppVersion.ts';
import { mountComponent } from '#test-harness';

describe('SbcAppVersion', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('validates closed-world VERSION_CHECK_STATUS values', () => {
    assert.equal(Object.isFrozen(VERSION_CHECK_STATUS), true);
    assert.equal(isVersionCheckStatus(VERSION_CHECK_STATUS.IDLE), true);
    assert.equal(isVersionCheckStatus(VERSION_CHECK_STATUS.CHECKING), true);
    assert.equal(isVersionCheckStatus(VERSION_CHECK_STATUS.UP_TO_DATE), true);
    assert.equal(isVersionCheckStatus(VERSION_CHECK_STATUS.UPDATE_AVAILABLE), true);
    assert.equal(isVersionCheckStatus(VERSION_CHECK_STATUS.ERROR), true);
    assert.equal(isVersionCheckStatus('unknown'), false);
    assert.equal(isVersionCheckStatus(42), false);
  });

  it('renders version badge asynchronously from manifest or fallback', async () => {
    const { el, root } = mountComponent(SbcAppVersion);
    await el.loadManifest();
    assert.match(root.innerHTML, /<span>/);
  });

  it('displays releaseId, short commitSha, ref, builtAt, and Copy SHA', async () => {
    globalThis.fetch = (async () =>
      ({
        ok: true,
        text: async () =>
          JSON.stringify({
            releaseId: 'sha-1111aaaa',
            commitSha: '1111aaaa2222bbbb3333cccc',
            ref: 'main',
            builtAt: '2026-12-31T18:29:33.000Z',
          }),
      }) as Response) as typeof fetch;

    const { el, root } = mountComponent(SbcAppVersion);
    await el.loadManifest();

    assert.match(root.innerHTML, /sha-1111aaaa · 1111aaaa \(main\) · 2026-12-31 18:29 UTC/);
    assert.match(root.innerHTML, /data-action="copy-sha"/);
    assert.match(root.innerHTML, /data-action="check-latest"/);

    const copied = await el.copySha();
    assert.equal(copied, true);
    assert.match(root.innerHTML, /SHA copied/);
  });

  it('checks latest version.json with cache-busting no-store and detects updates', async () => {
    const calls: Array<{ url: string; cache: RequestCache | undefined }> = [];
    let currentSha = '1111aaaa2222bbbb';

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, cache: init?.cache });
      return {
        ok: true,
        text: async () =>
          JSON.stringify({
            releaseId: `sha-${currentSha.slice(0, 8)}`,
            commitSha: currentSha,
            ref: 'main',
            builtAt: '2026-12-31T18:29:33.000Z',
          }),
      } as Response;
    }) as typeof fetch;

    const { el, root } = mountComponent(SbcAppVersion);
    await el.loadManifest();

    const sameStatus = await el.checkLatest();
    assert.equal(sameStatus, VERSION_CHECK_STATUS.UP_TO_DATE);
    assert.match(root.innerHTML, /Up to date/);
    const lastCall = calls[calls.length - 1];
    assert.ok(lastCall);
    assert.match(lastCall.url, /\/version\.json\?cb=\d+/);
    assert.equal(lastCall.cache, 'no-store');

    currentSha = '9999ffff0000eeee';
    const updateStatus = await el.checkLatest();
    assert.equal(updateStatus, VERSION_CHECK_STATUS.UPDATE_AVAILABLE);
    assert.match(root.innerHTML, /New build available — Reload/);
    assert.match(root.innerHTML, /data-action="reload"/);
  });

  it('reports error status when live version check fails', async () => {
    let fail = false;
    globalThis.fetch = (async () => {
      if (fail) return { ok: false, text: async () => '' } as Response;
      return {
        ok: true,
        text: async () => JSON.stringify({ releaseId: 'dev', commitSha: 'abcdef12', ref: 'main' }),
      } as Response;
    }) as typeof fetch;

    const { el, root } = mountComponent(SbcAppVersion);
    await el.loadManifest();
    fail = true;

    const errStatus = await el.checkLatest();
    assert.equal(errStatus, VERSION_CHECK_STATUS.ERROR);
    assert.match(root.innerHTML, /Check failed/);
  });
});

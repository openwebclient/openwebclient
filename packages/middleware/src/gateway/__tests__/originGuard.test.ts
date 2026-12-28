import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildCorsAndPnaHeaders, isOriginAllowed, resolveAllowedTargetUrl } from '../originGuard.ts';

describe('middleware/gateway/originGuard', () => {
  it('validates allowed origins including exact matches and wildcards', () => {
    assert.equal(isOriginAllowed(undefined, ['https://app.example.invalid']), true);
    assert.equal(isOriginAllowed('https://app.example.invalid', ['*']), true);
    assert.equal(isOriginAllowed('https://app.example.invalid', ['https://app.example.invalid']), true);
    assert.equal(isOriginAllowed('https://pr-42.openwebclient.web.app', ['https://*.openwebclient.web.app']), true);
    assert.equal(isOriginAllowed('https://evil.example.invalid', ['https://app.example.invalid']), false);
  });

  it('emits Chrome PNA allow header on preflight and origin-checked requests', () => {
    const headers = buildCorsAndPnaHeaders(
      {
        origin: 'https://openwebclient-workbench.web.app',
        'access-control-request-private-network': 'true',
      },
      {
        allowedOrigins: ['https://openwebclient-workbench.web.app'],
        allowPrivateNetwork: true,
      },
    );
    assert.equal(headers['access-control-allow-origin'], 'https://openwebclient-workbench.web.app');
    assert.equal(headers['access-control-allow-private-network'], 'true');
    assert.match(headers['access-control-allow-headers'] ?? '', /x-emby-authorization/);
    assert.match(headers['access-control-expose-headers'] ?? '', /Content-Range/);
  });

  it('blocks SSRF target overrides outside the configured allowlist', () => {
    const primary = 'http://127.0.0.1:8096';
    const okDirect = resolveAllowedTargetUrl('/System/Info/Public', {}, primary, [primary]);
    assert.equal(okDirect.ok, true);
    if (okDirect.ok) {
      assert.equal(okDirect.targetUrl.toString(), 'http://127.0.0.1:8096/System/Info/Public');
    }

    const encodedPath = `/proxy/t/${encodeURIComponent(primary)}/Videos/1/stream?Static=true`;
    const okProxyPath = resolveAllowedTargetUrl(encodedPath, {}, primary, [primary]);
    assert.equal(okProxyPath.ok, true);
    if (okProxyPath.ok) {
      assert.equal(okProxyPath.targetUrl.toString(), 'http://127.0.0.1:8096/Videos/1/stream?Static=true');
    }

    const blockedQuery = resolveAllowedTargetUrl('/proxy?target=http://169.254.169.254&path=/latest', {}, primary, [primary]);
    assert.equal(blockedQuery.ok, false);
    if (!blockedQuery.ok) {
      assert.equal(blockedQuery.status, 403);
      assert.equal(blockedQuery.code, 'TARGET_NOT_ALLOWED');
    }

    const blockedHeader = resolveAllowedTargetUrl('/Items', { 'x-openclient-target': 'https://evil.example.invalid' }, primary, [primary]);
    assert.equal(blockedHeader.ok, false);
  });
});

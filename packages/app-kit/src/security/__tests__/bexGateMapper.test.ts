import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BEX_ERROR_CODES,
  extractSecurityErrorCode,
  isReplayRevokedEnvelope,
  isTransientAuthStatus,
  mapBexUiGate,
  mapPlaybackAuthorization,
  parseZeroTrustSession,
} from '../bexGateMapper.ts';

describe('app-kit/security/bexGateMapper', () => {
  it('maps BEX restrictions, replay revocations, sessions, and playback authorization', () => {
    const limitEnv = {
      code: 429,
      type: 'Restriction',
      message: 'Concurrent stream limit (2) reached',
      data: { errorCode: BEX_ERROR_CODES.STREAM_LIMIT_REACHED, activeStreams: 2, maxConcurrentStreams: 2 },
    };
    const gate = mapBexUiGate(limitEnv);
    assert.equal(gate?.code, BEX_ERROR_CODES.STREAM_LIMIT_REACHED);
    assert.equal(gate?.ctaAction, 'release-other-stream');
    assert.equal(gate?.activeStreams, 2);

    assert.equal(extractSecurityErrorCode(limitEnv), BEX_ERROR_CODES.STREAM_LIMIT_REACHED);
    assert.equal(isReplayRevokedEnvelope({ code: 401, type: 'Err', message: 'Revoked', data: { errorCode: BEX_ERROR_CODES.TOKEN_REUSE_REVOKED } }), true);
    assert.equal(isTransientAuthStatus(503), true);
    assert.equal(isTransientAuthStatus(403), false);

    assert.equal(parseZeroTrustSession({ accessToken: 'a' }), null);
    const s = parseZeroTrustSession({ accessToken: 'a', refreshToken: 'r', familyId: 'f' });
    assert.equal(s?.generation, 1);

    const granted = mapPlaybackAuthorization({
      code: 200,
      type: 'OK',
      message: 'Granted',
      data: { leaseId: 'l-1', signedManifestUrl: 'https://edge.example/m.mpd', edgeSignedCookies: { Policy: 'p' } },
    });
    assert.equal(granted.authorized, true);
    assert.deepEqual(granted.edgeSignedCookies, { Policy: 'p' });

    const denied = mapPlaybackAuthorization(limitEnv);
    assert.equal(denied.authorized, false);
    assert.equal(denied.gate?.ctaAction, 'release-other-stream');
  });
});

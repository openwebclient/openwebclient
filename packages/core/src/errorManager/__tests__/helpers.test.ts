import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BusinessRestrictionErrorCodes,
  ERROR_CATEGORIES,
  ErrorPrefixes,
} from '#core/errorManager/constants';
import {
  ClientError,
  createBusinessRestrictionError,
  getRouteErrorPrefix,
  isBusinessRestrictionCode,
} from '#core/errorManager/helpers';

describe('errorManager helpers', () => {
  it('should classify BEX-* codes and resolve route error prefixes', () => {
    assert.equal(isBusinessRestrictionCode(BusinessRestrictionErrorCodes.STREAM_LIMIT_REACHED), true);
    assert.equal(isBusinessRestrictionCode('ERR_UNKNOWN'), false);

    assert.equal(getRouteErrorPrefix('/watch/ep-1'), ErrorPrefixes.PLAYER);
    assert.equal(getRouteErrorPrefix('/'), ErrorPrefixes.HOME_SCREEN);
    assert.equal(getRouteErrorPrefix(''), ErrorPrefixes.UNKNOWN);
  });

  it('should construct ClientError and business restriction errors and reject unknown BEX codes', () => {
    const err = new ClientError({
      code: 'ERR_NET',
      category: ERROR_CATEGORIES.NETWORK,
      message: 'Offline',
      routePath: '/browse',
    });
    assert.equal(err.routePrefix, ErrorPrefixes.BROWSE);
    assert.equal(err.isBusinessRestriction, false);

    const biz = createBusinessRestrictionError({
      code: BusinessRestrictionErrorCodes.MATURE_CONTENT,
      routePath: '/watch/1',
    });
    assert.equal(biz.category, ERROR_CATEGORIES.MATURITY);
    assert.equal(biz.isBusinessRestriction, true);
    assert.throws(() => createBusinessRestrictionError({ code: 'UNKNOWN_CODE' }), TypeError);
  });
});

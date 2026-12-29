import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  AppErrorCodes,
  BusinessRestrictionErrorCodes,
  ERROR_CATEGORIES,
  ErrorCategories,
  ErrorCodesService,
  ErrorPrefixes,
  ROUTE_CATEGORIES,
} from '#core/errorManager/constants';

describe('errorManager constants', () => {
  it('should expose frozen error categories, service codes, app codes, business restrictions, and route prefixes', () => {
    assert.equal(Object.isFrozen(ERROR_CATEGORIES), true);
    assert.equal(Object.isFrozen(BusinessRestrictionErrorCodes), true);
    assert.equal(ERROR_CATEGORIES.NETWORK, 'network');
    assert.equal(ErrorCategories.VIDEO_PLAYER, 'VIDEO_PLAYER');
    assert.equal(ErrorCodesService.PLAYER_SERVICE, 'PS');
    assert.equal(AppErrorCodes.PLAY_STREAM_ERROR, 8);
    assert.equal(BusinessRestrictionErrorCodes.STREAM_LIMIT_REACHED, 'BEX-STREAM-LIMIT-REACHED');
    assert.equal(ROUTE_CATEGORIES['/watch'], ErrorPrefixes.PLAYER);
    assert.equal(ROUTE_CATEGORIES['/browse'], ErrorPrefixes.BROWSE);
    assert.equal(ROUTE_CATEGORIES['/detail'], ErrorPrefixes.CONTENT_DETAILS);
    assert.equal(ROUTE_CATEGORIES['/details'], ErrorPrefixes.CONTENT_DETAILS);
  });
});

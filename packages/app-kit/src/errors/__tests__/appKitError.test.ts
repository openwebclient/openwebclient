import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  APP_KIT_ERROR_CODE,
  APP_KIT_ERROR_CODES,
  AppKitError,
  isAppKitErrorCode,
} from '../appKitError.ts';

describe('AppKitError catalog', () => {
  it('freezes APP_KIT_ERROR_CODE and APP_KIT_ERROR_CODES as a closed-world catalog', () => {
    assert.equal(Object.isFrozen(APP_KIT_ERROR_CODE), true);
    assert.equal(Object.isFrozen(APP_KIT_ERROR_CODES), true);
    assert.deepEqual(APP_KIT_ERROR_CODES, Object.values(APP_KIT_ERROR_CODE));
    assert.equal(APP_KIT_ERROR_CODES.length, 6);
  });

  it('validates canonical codes with isAppKitErrorCode and rejects invalid values', () => {
    for (const code of APP_KIT_ERROR_CODES) {
      assert.equal(isAppKitErrorCode(code), true);
    }
    assert.equal(isAppKitErrorCode('UNKNOWN_ERROR'), false);
    assert.equal(isAppKitErrorCode(''), false);
    assert.equal(isAppKitErrorCode(null), false);
    assert.equal(isAppKitErrorCode(undefined), false);
    assert.equal(isAppKitErrorCode(42), false);
  });

  it('constructs AppKitError with code, name, message, and optional ES2017-safe cause', () => {
    const rootCause = new TypeError('underlying failure');
    const withCause = new AppKitError(
      APP_KIT_ERROR_CODE.UNKNOWN_ROUTE_VIEW,
      'Unknown route view "bogus"',
      { cause: rootCause },
    );

    assert.ok(withCause instanceof Error);
    assert.ok(withCause instanceof AppKitError);
    assert.equal(withCause.name, 'AppKitError');
    assert.equal(withCause.code, APP_KIT_ERROR_CODE.UNKNOWN_ROUTE_VIEW);
    assert.equal(withCause.message, 'Unknown route view "bogus"');
    assert.equal(withCause.cause, rootCause);

    const withoutCause = new AppKitError(
      APP_KIT_ERROR_CODE.BOOT_SERVICES_UNINITIALIZED,
      'Services not initialized',
    );
    assert.equal(withoutCause.code, APP_KIT_ERROR_CODE.BOOT_SERVICES_UNINITIALIZED);
    assert.equal(withoutCause.cause, undefined);
  });
});

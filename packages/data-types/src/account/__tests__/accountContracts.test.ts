import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ACCOUNT_ACTION_KIND,
  ACCOUNT_ACTION_KINDS,
  ACCOUNT_SESSION_KIND,
  ACCOUNT_SESSION_KINDS,
  AUTH_FLOW_STEP_STATUS,
  AUTH_FLOW_STEP_STATUSES,
  isAccountActionKind,
  isAccountSessionKind,
  isAuthFlowStepStatus,
} from '@openwebclient/data-types/account';

describe('L0 account contracts & frozen closed-world enums', () => {
  it('freezes ACCOUNT_SESSION_KIND and validates via isAccountSessionKind', () => {
    assert.equal(Object.isFrozen(ACCOUNT_SESSION_KIND), true);
    assert.equal(Object.isFrozen(ACCOUNT_SESSION_KINDS), true);
    assert.deepEqual(ACCOUNT_SESSION_KINDS, ['anonymous', 'authenticated', 'expired']);
    assert.equal(isAccountSessionKind('anonymous'), true);
    assert.equal(isAccountSessionKind('authenticated'), true);
    assert.equal(isAccountSessionKind('expired'), true);
    assert.equal(isAccountSessionKind('guest'), false);
    assert.equal(isAccountSessionKind(null), false);
    assert.equal(isAccountSessionKind(123), false);
  });

  it('freezes ACCOUNT_ACTION_KIND and validates via isAccountActionKind', () => {
    assert.equal(Object.isFrozen(ACCOUNT_ACTION_KIND), true);
    assert.equal(Object.isFrozen(ACCOUNT_ACTION_KINDS), true);
    assert.deepEqual(ACCOUNT_ACTION_KINDS, [
      'sign-in',
      'sign-out',
      'switch-profile',
      'manage-connection',
      'navigate',
    ]);
    for (const kind of ACCOUNT_ACTION_KINDS) {
      assert.equal(isAccountActionKind(kind), true);
    }
    assert.equal(isAccountActionKind('delete-account'), false);
    assert.equal(isAccountActionKind(undefined), false);
  });

  it('freezes AUTH_FLOW_STEP_STATUS and validates via isAuthFlowStepStatus', () => {
    assert.equal(Object.isFrozen(AUTH_FLOW_STEP_STATUS), true);
    assert.equal(Object.isFrozen(AUTH_FLOW_STEP_STATUSES), true);
    assert.deepEqual(AUTH_FLOW_STEP_STATUSES, ['idle', 'pending', 'error', 'complete']);
    for (const status of AUTH_FLOW_STEP_STATUSES) {
      assert.equal(isAuthFlowStepStatus(status), true);
    }
    assert.equal(isAuthFlowStepStatus('failed'), false);
    assert.equal(isAuthFlowStepStatus({}), false);
  });
});

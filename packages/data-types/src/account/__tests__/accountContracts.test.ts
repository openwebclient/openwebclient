import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ACCOUNT_ACTION_KIND,
  ACCOUNT_ACTION_KINDS,
  ACCOUNT_SESSION_KIND,
  ACCOUNT_SESSION_KINDS,
  AUTH_FLOW_FIELD_TYPE,
  AUTH_FLOW_FIELD_TYPES,
  AUTH_FLOW_STEP_STATUS,
  AUTH_FLOW_STEP_STATUSES,
  SIDE_NAV_PROFILE_MODE,
  SIDE_NAV_PROFILE_MODES,
  COMPLIANCE_GATE_KIND,
  COMPLIANCE_GATE_KINDS,
  isAccountActionKind,
  isAccountSessionKind,
  isAuthFlowFieldType,
  isAuthFlowStepStatus,
  isComplianceGateKind,
  isSideNavProfileMode,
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

  it('freezes AUTH_FLOW_FIELD_TYPE and validates via isAuthFlowFieldType', () => {
    assert.equal(Object.isFrozen(AUTH_FLOW_FIELD_TYPE), true);
    assert.equal(Object.isFrozen(AUTH_FLOW_FIELD_TYPES), true);
    assert.deepEqual(AUTH_FLOW_FIELD_TYPES, ['text', 'password', 'url', 'select', 'readonly']);
    for (const fieldType of AUTH_FLOW_FIELD_TYPES) {
      assert.equal(isAuthFlowFieldType(fieldType), true);
    }
    assert.equal(isAuthFlowFieldType('checkbox'), false);
    assert.equal(isAuthFlowFieldType(null), false);
  });

  it('freezes SIDE_NAV_PROFILE_MODE and validates via isSideNavProfileMode', () => {
    assert.equal(Object.isFrozen(SIDE_NAV_PROFILE_MODE), true);
    assert.equal(Object.isFrozen(SIDE_NAV_PROFILE_MODES), true);
    assert.deepEqual(SIDE_NAV_PROFILE_MODES, ['navigate', 'menu']);
    for (const mode of SIDE_NAV_PROFILE_MODES) {
      assert.equal(isSideNavProfileMode(mode), true);
    }
    assert.equal(isSideNavProfileMode('drawer'), false);
    assert.equal(isSideNavProfileMode(undefined), false);
  });

  it('freezes COMPLIANCE_GATE_KIND and validates via isComplianceGateKind', () => {
    assert.equal(Object.isFrozen(COMPLIANCE_GATE_KIND), true);
    assert.equal(Object.isFrozen(COMPLIANCE_GATE_KINDS), true);
    assert.deepEqual(COMPLIANCE_GATE_KINDS, ['force-update', 'session-expired', 'tos', 'onboarding']);
    for (const kind of COMPLIANCE_GATE_KINDS) {
      assert.equal(isComplianceGateKind(kind), true);
    }
    assert.equal(isComplianceGateKind('maintenance'), false);
    assert.equal(isComplianceGateKind(null), false);
  });
});

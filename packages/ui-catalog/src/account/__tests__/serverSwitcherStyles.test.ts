import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SERVER_SWITCHER_STYLES } from '../serverSwitcherStyles.ts';

describe('account/serverSwitcherStyles', () => {
  it('exposes QuickConnect and server card CSS rules', () => {
    assert.ok(SERVER_SWITCHER_STYLES.includes('.qc-code'));
    assert.ok(SERVER_SWITCHER_STYLES.includes('.section'));
  });
});

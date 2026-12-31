import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ACCOUNT_MIGRATION_MODES,
  ACCOUNT_UI_EVENT,
  ADMIN_CONSOLE_TABS,
  CONNECTION_STEP_PHASE,
  CONNECTION_STEP_PHASES,
  HW_ACCELERATION_MODES,
  isAccountMigrationMode,
  isAdminConsoleTab,
  isConnectionStepPhase,
  isHwAccelerationMode,
  isProfileCustomizationMode,
  isServerFlavor,
  PROFILE_CUSTOMIZATION_MODES,
  SERVER_FLAVOR,
  SERVER_FLAVORS,
} from '../accountEnums.ts';

describe('accountEnums', () => {
  it('freezes server flavor, connection phase, and profile customization enums', () => {
    assert.equal(Object.isFrozen(SERVER_FLAVOR), true);
    assert.deepEqual(SERVER_FLAVORS, ['jellyfin', 'ott']);
    assert.equal(isServerFlavor('jellyfin'), true);
    assert.equal(isServerFlavor('plex'), false);

    assert.equal(Object.isFrozen(CONNECTION_STEP_PHASE), true);
    assert.deepEqual(CONNECTION_STEP_PHASES, [
      'disconnected',
      'probing',
      'connected',
      'authenticating',
      'authenticated',
    ]);
    assert.equal(isConnectionStepPhase('authenticated'), true);
    assert.equal(isConnectionStepPhase('idle'), false);

    assert.deepEqual(PROFILE_CUSTOMIZATION_MODES, ['customize', 'welcome', 'downgrade']);
    assert.equal(isProfileCustomizationMode('welcome'), true);
    assert.equal(isProfileCustomizationMode('edit'), false);
  });

  it('freezes migration, admin console, hw accel, and event constants', () => {
    assert.deepEqual(ACCOUNT_MIGRATION_MODES, ['migrate', 'soft-register', 'sso']);
    assert.equal(isAccountMigrationMode('sso'), true);
    assert.equal(isAccountMigrationMode('oauth'), false);

    assert.deepEqual(ADMIN_CONSOLE_TABS, [
      'overview',
      'users',
      'streams',
      'transcoding',
      'plugins',
      'tasks',
      'apikeys',
      'logs',
    ]);
    assert.equal(isAdminConsoleTab('transcoding'), true);
    assert.equal(isAdminConsoleTab('billing'), false);

    assert.deepEqual(HW_ACCELERATION_MODES, ['none', 'vaapi', 'nvenc', 'qsv', 'videotoolbox']);
    assert.equal(isHwAccelerationMode('nvenc'), true);
    assert.equal(isHwAccelerationMode('cuda'), false);

    assert.equal(Object.isFrozen(ACCOUNT_UI_EVENT), true);
    assert.equal(ACCOUNT_UI_EVENT.ADMIN_CONSOLE_ACTION, 'sbc-admin-console-action');
  });
});

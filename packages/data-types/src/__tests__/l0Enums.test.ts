import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as dt from '../index.ts';

describe('data-types Phase 1 L0 closed-world enums & guards', () => {
  const cases: ReadonlyArray<readonly [string, Readonly<Record<string, string>>, readonly string[], (v: unknown) => boolean]> = [
    ['CLIENT_CLASS', dt.CLIENT_CLASS, dt.CLIENT_CLASSES, dt.isClientClass],
    ['DEPLOYED_DEVICE', dt.DEPLOYED_DEVICE, dt.DEPLOYED_DEVICES, dt.isDeployedDevice],
    ['DRM_KEY_SYSTEM', dt.DRM_KEY_SYSTEM, dt.DRM_KEY_SYSTEMS, dt.isDrmKeySystem],
    ['FETCH_DEVICE_INFO_STATUS', dt.FETCH_DEVICE_INFO_STATUS, dt.FETCH_DEVICE_INFO_STATUSES, dt.isFetchDeviceInfoStatus],
    ['ERROR_DOMAIN', dt.ERROR_DOMAIN, dt.ERROR_DOMAINS, dt.isErrorDomain],
    ['ERROR_SEVERITY', dt.ERROR_SEVERITY, dt.ERROR_SEVERITIES, dt.isErrorSeverity],
    ['ERROR_RECOVERY_ACTION', dt.ERROR_RECOVERY_ACTION, dt.ERROR_RECOVERY_ACTIONS, dt.isErrorRecoveryAction],
    ['LOG_LEVEL', dt.LOG_LEVEL, dt.LOG_LEVELS, dt.isLogLevel],
    ['MEDIA_ITEM_KINDS', dt.MEDIA_ITEM_KINDS, dt.MEDIA_ITEM_KIND_VALUES, dt.isMediaItemKind],
    ['READING_DIRECTION', dt.READING_DIRECTION, dt.READING_DIRECTIONS, dt.isReadingDirection],
    ['READER_FORMAT', dt.READER_FORMAT, dt.READER_FORMATS, dt.isReaderFormat],
    ['SUBTITLE_DIAGNOSTIC_STATE', dt.SUBTITLE_DIAGNOSTIC_STATE, dt.SUBTITLE_DIAGNOSTIC_STATES, dt.isSubtitleDiagnosticState],
    ['SUBTITLE_RECOVERY_ACTION', dt.SUBTITLE_RECOVERY_ACTION, dt.SUBTITLE_RECOVERY_ACTIONS, dt.isSubtitleRecoveryAction],
    ['TRANSPORT_MODE', dt.TRANSPORT_MODE, dt.TRANSPORT_MODES, dt.isTransportMode],
  ];

  for (const [name, obj, values, guard] of cases) {
    it(`${name} is frozen and its guard accepts all values and rejects invalid inputs`, () => {
      assert.equal(Object.isFrozen(obj), true);
      assert.equal(Object.isFrozen(values), true);
      assert.deepEqual(values, Object.values(obj));
      for (const value of values) assert.equal(guard(value), true);
      assert.equal(guard('__invalid__'), false);
      assert.equal(guard(null), false);
      assert.equal(guard(42), false);
    });
  }
});

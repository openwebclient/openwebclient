import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CLIENT_CLASSES, FetchDeviceInfoStatus } from '#src/enums';
import {
  selectClientClass,
  selectDRMs,
  selectDeviceContext,
  selectDeviceInfo,
  selectExitAppCallback,
  selectFetchDeviceInfoStatus,
  selectIsAnOldDevice,
  selectIsFetchDeviceInfoDone,
  selectIsNativeKeyboardPresent,
  selectIsTTSEnabled,
  selectLoadDeviceScripts,
  selectPlaybackProfile,
  selectRequiresVirtualKeyboard,
  selectSafeAreaInsetPx,
  selectSpeakUsingTTS,
  selectTargetId,
  selectVideoCapabilityProfile,
} from '#src/selectors/deviceSelectors';
import { initialDeviceInfoState } from '#src/state/initialState';

describe('selectors/deviceSelectors', () => {
  it('evaluates every deviceInfo selector with safe fallbacks and normalized state reads', () => {
    const ctx = initialDeviceInfoState.deviceContext;
    const loadingState = { deviceInfo: { deviceContext: ctx, fetchDeviceInfoStatus: FetchDeviceInfoStatus.LOADING } };
    const doneState = { deviceInfo: { deviceContext: ctx, fetchDeviceInfoStatus: FetchDeviceInfoStatus.SUCCEEDED } };

    assert.equal(selectDeviceInfo(null).fetchDeviceInfoStatus, FetchDeviceInfoStatus.IDLE);
    assert.equal(selectDeviceContext(doneState).targetId, 'desktop-web');
    assert.equal(selectTargetId(doneState), 'desktop-web');
    assert.equal(selectClientClass(doneState), ctx.clientClass);
    assert.ok(selectVideoCapabilityProfile(doneState));
    assert.ok(selectPlaybackProfile(doneState));
    assert.equal(selectIsAnOldDevice(doneState), false);
    assert.equal(selectIsTTSEnabled(doneState), false);
    assert.equal(selectIsNativeKeyboardPresent(doneState), true);
    assert.equal(selectRequiresVirtualKeyboard(doneState), false);
    assert.equal(selectSafeAreaInsetPx(doneState), 0);
    assert.ok(selectDRMs(doneState).length >= 1);
    assert.equal(typeof selectExitAppCallback(doneState), 'function');
    assert.equal(typeof selectSpeakUsingTTS(doneState), 'function');
    assert.equal(typeof selectLoadDeviceScripts(doneState), 'function');
    assert.equal(selectFetchDeviceInfoStatus(loadingState), FetchDeviceInfoStatus.LOADING);
    assert.equal(selectIsFetchDeviceInfoDone(loadingState), false);
    assert.equal(selectIsFetchDeviceInfoDone(doneState), true);

    const mockState = {
      deviceInfo: {
        ...initialDeviceInfoState,
        deviceContext: {
          ...ctx,
          targetId: 'webos',
          clientClass: CLIENT_CLASSES.SMART_TV,
          isAnOldDevice: false,
        },
      },
    };
    assert.equal(selectDeviceContext(mockState).targetId, 'webos');
    assert.equal(selectTargetId(mockState), 'webos');
    assert.equal(selectClientClass(mockState), 'smart-tv');
    assert.equal(selectIsAnOldDevice(mockState), false);
    assert.equal(selectTargetId({}), 'desktop-web');
  });
});

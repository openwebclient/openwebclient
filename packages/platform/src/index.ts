export type {
  ClientClass, DeployedDeviceValue, DeviceContext, DeviceContextOptions, DeviceDetectionProbe, DeviceInfoSlice, DeviceLifecycleHooks,
  DrmKeySystem, ExitAppResult, FetchDeviceInfoStatusValue, GamepadButtonLabels, RuntimeGlobalLike, VideoCapabilityProfile
} from './types.ts';
export {
  selectClientClass, selectDRMs, selectDeviceContext, selectDeviceInfo, selectExitAppCallback, selectFetchDeviceInfoStatus,
  selectIsAnOldDevice, selectIsFetchDeviceInfoDone, selectIsNativeKeyboardPresent, selectIsTTSEnabled, selectLoadDeviceScripts,
  selectPlaybackProfile, selectRequiresVirtualKeyboard, selectSafeAreaInsetPx, selectSpeakUsingTTS, selectTargetId,
  selectVideoCapabilityProfile, type DeviceStateLike
} from './selectors/index.ts';
export { PLATFORM_PROFILES, createDeviceContext, detectTargetPlatform, type CreateDeviceContextOptions } from './deviceContext.ts';
export {
  DEFAULT_GAMEPAD_DEADZONE, DEFAULT_GAMEPAD_REPEAT_DELAY_MS, DEFAULT_GAMEPAD_REPEAT_INTERVAL_MS, INPUT_ACTIONS, bindInputModalityDom,
  createGamepadPoller, createInputManager, extractGamepadActions, resolveAxisDirection, type BindInputModalityDomOptions,
  type CreateInputManagerOptions, type ExtractGamepadActionsOptions, type ExtractedGamepadAction, type GamepadCollectionLike,
  type GamepadPoller, type GamepadPollerOptions, type GamepadSnapshotLike, type InputAction, type InputManager, type KeyEventLike,
  type ModalityDocumentLike
} from './input/index.ts';
export {
  collectFocusableElements, createSpatialDomNavigator, findNearestRectInDirection, type SpatialCandidate, type SpatialDirection,
  type SpatialDomNavigator, type SpatialElementLike, type SpatialNodeLike, type SpatialRectLike
} from './spatialDom/index.ts';
export { installAutomationBridge, type AutomationBridgeApi, type AutomationBridgeTarget } from './automation/index.ts';
export {
  DEBUG_SLICE_KEY, installDebugInspector, isDebugSliceKey, redactSensitiveValue, type DebugAppInfo, type DebugHelpEntry,
  type DebugInspectorApi, type DebugInspectorHandle, type DebugInspectorOptions, type DebugSliceKey, type DebugStateListener
} from './debug/index.ts';

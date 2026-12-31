export {
  ACCOUNT_MENU_EVENT,
  SbcAccountMenu,
  type AccountMenuActionDetail,
  type AccountMenuEventName,
} from '../menu/index.ts';
export { SbcAuthGate } from './SbcAuthGate.ts';
export {
  SbcStepFlowModal,
  createJellyfinAuthFlowPlugin,
  type JellyfinAuthFlowOptions,
  type JellyfinAuthMethod,
  type JellyfinAuthResult,
  type JellyfinAuthSession,
  type JellyfinProbeResult,
  type StepFlowHistoryPort,
} from '../stepFlow/index.ts';
export { SbcAvatarPicker } from './SbcAvatarPicker.ts';
export { SbcBackdropPicker } from './SbcBackdropPicker.ts';
export { SbcMetadataEditor, type EditableMetadataItem } from './SbcMetadataEditor.ts';
export {
  SbcProfileCustomization,
  type ProfileCustomizationConfig,
} from './SbcProfileCustomization.ts';
export { SbcProfileSwitcher } from './SbcProfileSwitcher.ts';
export { SbcServerSwitcher } from './SbcServerSwitcher.ts';
export type {
  ConnectionStepPhase,
  InlineErrorBannerState,
  QuickConnectUiState,
  SavedServerRecord,
  ServerConnectionStepState,
} from './types.ts';
export { SbcSettingsPanel } from './SbcSettingsPanel.ts';
export {
  PROFILE_AVATARS,
  PROFILE_BACKDROPS,
  computeProfileDowngradePlan,
  type ProfileAvatarAsset,
  type ProfileBackdropAsset,
  type ProfileDowngradeSummary,
} from './profileAssets.ts';

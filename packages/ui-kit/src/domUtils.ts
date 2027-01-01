/** Shared SSR-safe Web Component primitives, deterministic teardown, kill-switches, and DI localization. */
export {
  BaseElement,
  ensureShadowRoot,
  getComponentMemoryStats,
  resetComponentMemoryStats,
  type ComponentMemoryStats,
} from './baseElement.ts';
export {
  appendChildSafe,
  asInteractiveElement,
  clearMediaElementNode,
  getEventDetailRecord,
  isElementDisabled,
  isKeyboardEventLike,
  isObjectLike,
  parseJsonRecord,
  readElementChecked,
  readElementValue,
  readRecordBoolean,
  readRecordNumber,
  readRecordString,
  setControlDisabled,
  setElementHidden,
  writeElementChecked,
  writeElementValue,
  type DomControlLike,
  type KeyboardEventLike,
} from './domGuards.ts';
export {
  emitComponentEvent,
  escapeHtml,
  sanitizeCssUrl,
  setComponentTranslator,
  tComponent,
  type ComponentTranslator,
} from './htmlHelpers.ts';
export {
  ROVING_ORIENTATION,
  bindRovingFocusRow,
  isEditableEventTarget,
  isNativeArrowControl,
  keepShadowFocus,
  resolveEventOrigin,
  trapModalFocusKeyDown,
  type ComposedEventLike,
  type RovingFocusOptions,
  type RovingOrientation,
} from './interactionUtils.ts';
export {
  ARIA_STATE_ATTR,
  isAriaStateAttr,
  type AriaStateAttr,
} from './uiKitConstants.ts';
export {
  bindComponentKillSwitch,
  isComponentKilled,
  setComponentFeatureFlags,
  type ComponentFeatureFlagsLike,
  type ComponentFlagBusLike,
} from './killSwitch.ts';

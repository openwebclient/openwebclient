export {
  ROVING_ORIENTATION, ARIA_STATE_ATTR, BaseElement, appendChildSafe, asInteractiveElement, bindComponentKillSwitch, bindRovingFocusRow, clearMediaElementNode,
  emitComponentEvent, ensureShadowRoot, escapeHtml, getComponentMemoryStats, getEventDetailRecord, isAriaStateAttr, isComponentKilled, isEditableEventTarget,
  isElementDisabled, isKeyboardEventLike, isNativeArrowControl, isObjectLike, keepShadowFocus, parseJsonRecord, readElementChecked,
  readElementValue, readRecordBoolean, readRecordNumber, readRecordString, resetComponentMemoryStats, resolveEventOrigin, sanitizeCssUrl,
  setComponentFeatureFlags, setComponentTranslator, setControlDisabled, setElementHidden, tComponent, trapModalFocusKeyDown,
  writeElementChecked, writeElementValue, type AriaStateAttr, type ComponentFeatureFlagsLike, type ComponentFlagBusLike, type ComponentMemoryStats,
  type ComponentTranslator, type ComposedEventLike, type DomControlLike, type KeyboardEventLike, type RovingFocusOptions, type RovingOrientation
} from './domUtils.ts';
export { PatchableElement, applyConstructableStyle } from './patchableElement.ts';
export { adoptSharedStyles, clearSharedStyleCache, getSharedStyleCacheSize, type SharedStyleTarget } from './adoptSharedStyles.ts';
export {
  canPlayAmbientPreview, detectRuntimeAmbientPreviewGate, teardownAmbientVideo, type AmbientPreviewGateInput
} from './ambientPreviewGate.ts';
export {
  createLazyComponentRegistry, type ComponentGroupEntry, type ComponentGroupLoader, type CustomElementsRegistryLike,
  type LazyComponentRegistry, type LazyComponentRegistryConfig
} from './lazyComponentRegistry.ts';
export { SBC_DESIGN_TOKENS, SBC_INTERACTIVE_CSS, renderDesignTokenCssBlock } from './tokens.ts';
export { SBC_SHARED_PRIMITIVE_CSS, SBC_SHELL_BASE_CSS, SBC_UI_CONSTANTS } from './styles/index.ts';
export {
  DEFAULT_DISPLAY_THEME_STORAGE_KEY, DEFAULT_THEME_ID, DEVICE_TARGET_OPTIONS, GOLDEN_WIND_THEME, LIGHT_THEME_CSS_VARIABLES,
  MIDNIGHT_CINEMA_THEME, OBSIDIAN_SKY_THEME, SBC_LIGHT_THEME_CSS, SOLAR_ANIME_THEME, THEME_PRESETS, applyDeviceTargetPresentation,
  applyDisplayTheme, applyTheme, composeTheme, formatDeviceCapabilitySummary, getActiveTheme, listThemePresets, renderThemeStyleSheet,
  resetThemeManager, resolveDeviceUiMode, resolveInitialTheme, resolveTheme, subscribeTheme, themeToCssVariables, toggleTheme,
  type BrandAccentMotif, type DevicePresentationContextLike, type DevicePresentationResult, type DeviceTargetOption, type DeviceUiMode,
  type DisplayThemeRuntimeOptions, type DisplayThemeStorageLike, type SbcThemeMode, type ThemeBrand, type ThemeChangeListener,
  type ThemeDefinition, type ThemeDocumentLike, type ThemeMotion, type ThemeOverrides, type ThemePalette, type ThemePresetId,
  type ThemeShape, type ThemeStyleElementLike, type ThemeTargetElementLike, type ThemeTypography
} from './theme/index.ts';
export {
  BADGE_TONE, SbcBadge, SbcConfirmDialog, SbcEmptyState, SbcMediaCard, SbcPaginationBar, SbcProgressBar, SbcQrCode, SbcSlider, SbcSpinner,
  computeProgressPercent, isBadgeTone, type BadgeTone, type MediaCardData, type SbcSliderEventDetail
} from './atoms/index.ts';
export {
  DEFAULT_NAV_LABELS, DEFAULT_NOTIFICATION_AUTO_DISMISS_MS, NAV_LABEL_KEY, NOTIFICATION_AUTO_DISMISS_ATTR,
  RESPONSIVE_IMAGE_FORMAT, SIDE_NAV_EVENT, SIDE_NAV_EVENT_NAMES, SIDE_NAV_LAYOUT, SbcAppVersion,
  SbcAuditTracePanel, SbcBeforeAfterCard, SbcButton, SbcColdStartBanner, SbcModal, SbcNotificationCenter,
  SbcResponsiveImage, SbcSideNav, SbcVirtualKeyboard, VERSION_CHECK_STATUS, buildSrcSet,
  isNavLabelKey, isSideNavEventName, isSideNavLayout, isVersionCheckStatus, resolveNavLabel,
  type AuditTraceEntry, type BeforeAfterContrast, type ColdStartStep, type NavLabelKey, type NavLabelTranslator,
  type NotificationItem, type PlainGlossaryTerm, type ResponsiveImageFormat, type ResponsiveImageSource,
  type SideNavEventName, type SideNavItem, type SideNavLayout, type SideNavProfileConfig,
  type SideNavUtilityState, type VersionCheckStatus, type VersionManifestInfo,
} from './primitives/index.ts';

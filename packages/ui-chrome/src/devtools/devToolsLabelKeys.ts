import { createEnumGuard, freezeEnumValues } from '@openwebclient/data-types/account';

/** Typed i18n label keys for `@openwebclient/ui-chrome` DevTools overlay & Layout Inspector components. */
export const DEVTOOLS_LABEL_KEY = /*#__PURE__*/ Object.freeze({
  OVERLAY_THEME_PRESET: 'uiChrome.devtools.themePreset',
  OVERLAY_DEVICE_TARGET: 'uiChrome.devtools.deviceTarget',
  OVERLAY_BACKEND_SOURCE: 'uiChrome.devtools.backendSource',
  OVERLAY_SWITCHING: 'uiChrome.devtools.switching',
  OVERLAY_CLOSE_LAB: 'uiChrome.devtools.closeLab',
  OVERLAY_TRIGGER: 'uiChrome.devtools.trigger',
  OVERLAY_TRIGGER_ARIA: 'uiChrome.devtools.triggerAria',
  OVERLAY_TRIGGER_TITLE: 'uiChrome.devtools.triggerTitle',
  OVERLAY_DRAWER_ARIA: 'uiChrome.devtools.drawerAria',
  OVERLAY_DRAWER_TITLE: 'uiChrome.devtools.drawerTitle',
  OVERLAY_CLOSE: 'uiChrome.devtools.close',
  OVERLAY_FEATURE_FLAGS: 'uiChrome.devtools.featureFlags',
  OVERLAY_TOGGLE: 'uiChrome.devtools.toggle',
  OVERLAY_NO_FLAGS: 'uiChrome.devtools.noFlags',
  OVERLAY_TELEMETRY: 'uiChrome.devtools.telemetry',
  OVERLAY_NO_EVENTS: 'uiChrome.devtools.noEvents',
  OVERLAY_LAYOUT_OVERRIDE: 'uiChrome.devtools.layoutOverride',
  OVERLAY_STRICT_NOTE: 'uiChrome.devtools.strictNote',
  OVERLAY_DISPLAY_MATRIX: 'uiChrome.devtools.displayMatrix',
  OVERLAY_STRICT_BINDING: 'uiChrome.devtools.strictBinding',
  OVERLAY_DOGFOOD_SCALE: 'uiChrome.devtools.dogfoodScale',
  OVERLAY_DOGFOOD_SCALE_ARIA: 'uiChrome.devtools.dogfoodScaleAria',
  INSPECTOR_TRIGGER: 'uiChrome.inspector.trigger',
  INSPECTOR_TRIGGER_TITLE: 'uiChrome.inspector.triggerTitle',
  INSPECTOR_PANEL_ARIA: 'uiChrome.inspector.panelAria',
  INSPECTOR_TITLE: 'uiChrome.inspector.title',
  INSPECTOR_SUBTITLE: 'uiChrome.inspector.subtitle',
  INSPECTOR_CLOSE: 'uiChrome.inspector.close',
  INSPECTOR_FLAG_SECTION: 'uiChrome.inspector.flagSection',
  INSPECTOR_STRICT_LABEL: 'uiChrome.inspector.strictLabel',
  INSPECTOR_STRICT_ARIA: 'uiChrome.inspector.strictAria',
  INSPECTOR_STRICT_REASON: 'uiChrome.inspector.strictReason',
  INSPECTOR_PRESETS_SECTION: 'uiChrome.inspector.presetsSection',
  INSPECTOR_DIMS_SECTION: 'uiChrome.inspector.dimsSection',
  INSPECTOR_WIDTH_ARIA: 'uiChrome.inspector.widthAria',
  INSPECTOR_HEIGHT_ARIA: 'uiChrome.inspector.heightAria',
  INSPECTOR_ROTATE: 'uiChrome.inspector.rotate',
  INSPECTOR_ROTATE_ARIA: 'uiChrome.inspector.rotateAria',
  INSPECTOR_SCALE_ARIA: 'uiChrome.inspector.scaleAria',
  INSPECTOR_AUDIT_SECTION: 'uiChrome.inspector.auditSection',
  INSPECTOR_BOX_LEAKS: 'uiChrome.inspector.boxLeaks',
  INSPECTOR_SWEEP_HINT: 'uiChrome.inspector.sweepHint',
  INSPECTOR_SWEEP_BTN: 'uiChrome.inspector.sweepBtn',
  INSPECTOR_CLEAN_URL: 'uiChrome.inspector.cleanUrl',
  INSPECTOR_THEME_LIGHT: 'uiChrome.inspector.themeLight',
  INSPECTOR_THEME_DARK: 'uiChrome.inspector.themeDark',
  INSPECTOR_THEME_PRESETS_ARIA: 'uiChrome.inspector.themePresetsAria',
} as const);

/** Union of all canonical `@openwebclient/ui-chrome` DevTools & Inspector label keys. */
export type DevToolsLabelKey = (typeof DEVTOOLS_LABEL_KEY)[keyof typeof DEVTOOLS_LABEL_KEY];

/** Ordered canonical DevTools & Inspector label keys for runtime guards and exhaustive tests. */
export const DEVTOOLS_LABEL_KEYS: readonly DevToolsLabelKey[] = freezeEnumValues(DEVTOOLS_LABEL_KEY);

/** Runtime type guard checking whether a value is a canonical `DevToolsLabelKey`. */
export const isDevToolsLabelKey = createEnumGuard(DEVTOOLS_LABEL_KEYS);

/** Optional translator callback for `@openwebclient/ui-chrome` DevTools & Inspector UI copy catalogs. */
export type DevToolsCopyTranslator = (key: DevToolsLabelKey) => string | undefined;

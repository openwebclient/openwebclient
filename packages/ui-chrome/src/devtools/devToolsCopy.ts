import {
  DEVTOOLS_LABEL_KEY,
  DEVTOOLS_LABEL_KEYS,
  isDevToolsLabelKey,
  type DevToolsCopyTranslator,
  type DevToolsLabelKey,
} from './devToolsLabelKeys.ts';

export {
  DEVTOOLS_LABEL_KEY,
  DEVTOOLS_LABEL_KEYS,
  isDevToolsLabelKey,
  type DevToolsCopyTranslator,
  type DevToolsLabelKey,
};

/** Default English UI copy for `@openwebclient/ui-chrome` DevTools overlay & Layout Inspector components. */
export const DEFAULT_DEVTOOLS_LABELS: Readonly<Record<DevToolsLabelKey, string>> = /*#__PURE__*/ Object.freeze({
  [DEVTOOLS_LABEL_KEY.OVERLAY_THEME_PRESET]: 'Theme Preset',
  [DEVTOOLS_LABEL_KEY.OVERLAY_DEVICE_TARGET]: 'Device Target',
  [DEVTOOLS_LABEL_KEY.OVERLAY_BACKEND_SOURCE]: 'Backend Source',
  [DEVTOOLS_LABEL_KEY.OVERLAY_SWITCHING]: 'Switching…',
  [DEVTOOLS_LABEL_KEY.OVERLAY_CLOSE_LAB]: 'Close Lab',
  [DEVTOOLS_LABEL_KEY.OVERLAY_TRIGGER]: 'DevTools',
  [DEVTOOLS_LABEL_KEY.OVERLAY_TRIGGER_ARIA]: 'Open Developer Tools (Shift+D)',
  [DEVTOOLS_LABEL_KEY.OVERLAY_TRIGGER_TITLE]: 'Developer Tools (Shift+D)',
  [DEVTOOLS_LABEL_KEY.OVERLAY_DRAWER_ARIA]: 'Developer Diagnostics & Runtime Controls',
  [DEVTOOLS_LABEL_KEY.OVERLAY_DRAWER_TITLE]: 'OpenClient DevTools',
  [DEVTOOLS_LABEL_KEY.OVERLAY_CLOSE]: 'Close',
  [DEVTOOLS_LABEL_KEY.OVERLAY_FEATURE_FLAGS]: 'Feature Flags',
  [DEVTOOLS_LABEL_KEY.OVERLAY_TOGGLE]: 'Toggle',
  [DEVTOOLS_LABEL_KEY.OVERLAY_NO_FLAGS]: 'No active feature flags',
  [DEVTOOLS_LABEL_KEY.OVERLAY_TELEMETRY]: 'Runtime Telemetry',
  [DEVTOOLS_LABEL_KEY.OVERLAY_NO_EVENTS]: 'No events recorded yet',
  [DEVTOOLS_LABEL_KEY.OVERLAY_LAYOUT_OVERRIDE]: 'Layout Override',
  [DEVTOOLS_LABEL_KEY.OVERLAY_STRICT_NOTE]:
    'Auto layout is locked to live viewport size. Uncheck strictBinding to test manual layout overrides or scale scrubbing.',
  [DEVTOOLS_LABEL_KEY.OVERLAY_DISPLAY_MATRIX]: 'Display Matrix &amp; Dogfood Scale',
  [DEVTOOLS_LABEL_KEY.OVERLAY_STRICT_BINDING]: 'strictBinding (auto ResizeObserver)',
  [DEVTOOLS_LABEL_KEY.OVERLAY_DOGFOOD_SCALE]: 'Dogfood Scale 0 → 1',
  [DEVTOOLS_LABEL_KEY.OVERLAY_DOGFOOD_SCALE_ARIA]: 'Dogfood Scale 0 to 1',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_TRIGGER]: 'Inspect Layout',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_TRIGGER_TITLE]: 'Inspect Layout (Shift+D)',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_PANEL_ARIA]: 'Display Matrix Layout Inspector',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_TITLE]: 'Display Matrix Inspector',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_SUBTITLE]: 'RFC-005 Container Matrix · Live Controls',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_CLOSE]: 'Close',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_FLAG_SECTION]: '1. Feature Flag',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_STRICT_LABEL]: 'Strict Binding (Auto)',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_STRICT_ARIA]: 'Strict Binding Auto',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_STRICT_REASON]:
    'Strict Binding is active — turn it off above to override device presets, W × H, or 0→1 scale manually.',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_PRESETS_SECTION]: '2. DeviceContext Presets',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_DIMS_SECTION]: '3. Precision W × H &amp; 0 → 1 Scale',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_WIDTH_ARIA]: 'Simulated container width in pixels',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_HEIGHT_ARIA]: 'Simulated container height in pixels',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_ROTATE]: '⇄ Rotate',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_ROTATE_ARIA]: 'Rotate width and height',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_SCALE_ARIA]: 'Continuous 0 to 1 layout scale',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_AUDIT_SECTION]: '4. Live Matrix Readout &amp; Audit',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_BOX_LEAKS]: 'Box Leaks',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_SWEEP_HINT]: 'Run 11-step 320px–1920px box containment sweep',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_SWEEP_BTN]: 'Run 0→1 Sweep',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_CLEAN_URL]: '(auto — clean URL)',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_THEME_LIGHT]: 'Light · Switch to Dark',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_THEME_DARK]: 'Dark · Switch to Light',
  [DEVTOOLS_LABEL_KEY.INSPECTOR_THEME_PRESETS_ARIA]: 'Theme presets',
});

/** Resolves a DevTools/Inspector UI label key via optional translator `t`, falling back to `DEFAULT_DEVTOOLS_LABELS`. */
export const resolveDevToolsCopy = (key: DevToolsLabelKey, t?: DevToolsCopyTranslator): string =>
  t?.(key) ?? DEFAULT_DEVTOOLS_LABELS[key];

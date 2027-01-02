import {
  CHROME_LABEL_KEY,
  CHROME_LABEL_KEYS,
  isChromeLabelKey,
  type ChromeCopyTranslator,
  type ChromeLabelKey,
} from './chromeLabelKeys.ts';

export {
  CHROME_LABEL_KEY,
  CHROME_LABEL_KEYS,
  isChromeLabelKey,
  type ChromeCopyTranslator,
  type ChromeLabelKey,
};

/** Default English UI copy for `@openwebclient/ui-chrome` shell, error, tour, persona, theme & glossary components. */
export const DEFAULT_CHROME_LABELS: Readonly<Record<ChromeLabelKey, string>> = /*#__PURE__*/ Object.freeze({
  [CHROME_LABEL_KEY.ERROR_DEFAULT_TITLE]: 'Something Went Wrong',
  [CHROME_LABEL_KEY.ERROR_DEFAULT_MESSAGE]: 'Something went wrong while loading this view.',
  [CHROME_LABEL_KEY.ERROR_REF_PREFIX]: 'Ref:',
  [CHROME_LABEL_KEY.ERROR_ACTION_RECONNECT]: 'Reconnect Server',
  [CHROME_LABEL_KEY.ERROR_ACTION_REAUTH]: 'Sign In Again',
  [CHROME_LABEL_KEY.ERROR_ACTION_RETRY]: 'Retry',
  [CHROME_LABEL_KEY.ERROR_ACTION_HOME]: 'Return Home',
  [CHROME_LABEL_KEY.ERROR_ACTION_COPY_CODE]: 'Copy Diagnostic Code',
  [CHROME_LABEL_KEY.ERROR_ACTION_DISMISS]: 'Dismiss',
  [CHROME_LABEL_KEY.TOUR_EYEBROW]: 'Interactive Guided Walkthrough',
  [CHROME_LABEL_KEY.TOUR_HEADING]: 'Try OpenClient in 30 Seconds',
  [CHROME_LABEL_KEY.TOUR_DISMISS_DONE]: 'Done · Hide',
  [CHROME_LABEL_KEY.TOUR_DISMISS]: 'Dismiss',
  [CHROME_LABEL_KEY.TOUR_DISMISS_DONE_ARIA]: 'Done, hide guided walkthrough',
  [CHROME_LABEL_KEY.TOUR_DISMISS_ARIA]: 'Dismiss guided walkthrough',
  [CHROME_LABEL_KEY.TOUR_STEP_COMPLETED]: 'Completed',
  [CHROME_LABEL_KEY.PERSONA_EYEBROW]: '6-Role Stakeholder Deep Dive',
  [CHROME_LABEL_KEY.PERSONA_HEADING]: 'Evaluate OpenClient By Role',
  [CHROME_LABEL_KEY.PERSONA_COLLAPSE]: 'Click to Collapse',
  [CHROME_LABEL_KEY.PERSONA_EXPAND]: 'Click to Expand',
  [CHROME_LABEL_KEY.PERSONA_SWITCHER_ARIA]: 'Role perspective switcher',
  [CHROME_LABEL_KEY.THEME_TOGGLE_DARK]: 'Switch to dark theme',
  [CHROME_LABEL_KEY.THEME_TOGGLE_LIGHT]: 'Switch to light theme',
  [CHROME_LABEL_KEY.THEME_TOGGLE_ARIA]: 'Toggle light and dark theme',
  [CHROME_LABEL_KEY.GLOSSARY_HEADING]: 'Plain-Language Technical Glossary',
  [CHROME_LABEL_KEY.GLOSSARY_NO_TERMS]: 'No terms registered',
  [CHROME_LABEL_KEY.GLOSSARY_COLLAPSE]: 'Click to Collapse',
  [CHROME_LABEL_KEY.GLOSSARY_EXPAND]: 'Click to Expand',
  [CHROME_LABEL_KEY.SHELL_SKIP_LINK]: 'Skip to main content',
  [CHROME_LABEL_KEY.SHELL_PERSONA_ARIA]: 'Role-Perspective Deep Dive',
  [CHROME_LABEL_KEY.SHELL_TOUR_ARIA]: 'Interactive Guided Walkthrough',
  [CHROME_LABEL_KEY.SHELL_GLOSSARY_HEADING]: 'Streaming & Smart TV Glossary',
});

/** Resolves a chrome UI label key via optional translator `t`, falling back to `DEFAULT_CHROME_LABELS`. */
export const resolveChromeCopy = (key: ChromeLabelKey, t?: ChromeCopyTranslator): string =>
  t?.(key) ?? DEFAULT_CHROME_LABELS[key];

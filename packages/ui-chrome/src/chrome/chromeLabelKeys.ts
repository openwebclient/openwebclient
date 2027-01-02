import { createEnumGuard, freezeEnumValues } from '@openwebclient/data-types/account';

/** Typed i18n label keys for `@openwebclient/ui-chrome` shell, error, tour, persona, theme & glossary components. */
export const CHROME_LABEL_KEY = /*#__PURE__*/ Object.freeze({
  ERROR_DEFAULT_TITLE: 'uiChrome.error.defaultTitle',
  ERROR_DEFAULT_MESSAGE: 'uiChrome.error.defaultMessage',
  ERROR_REF_PREFIX: 'uiChrome.error.refPrefix',
  ERROR_ACTION_RECONNECT: 'uiChrome.error.actionReconnect',
  ERROR_ACTION_REAUTH: 'uiChrome.error.actionReauth',
  ERROR_ACTION_RETRY: 'uiChrome.error.actionRetry',
  ERROR_ACTION_HOME: 'uiChrome.error.actionHome',
  ERROR_ACTION_COPY_CODE: 'uiChrome.error.actionCopyCode',
  ERROR_ACTION_DISMISS: 'uiChrome.error.actionDismiss',
  TOUR_EYEBROW: 'uiChrome.tour.eyebrow',
  TOUR_HEADING: 'uiChrome.tour.heading',
  TOUR_DISMISS_DONE: 'uiChrome.tour.dismissDone',
  TOUR_DISMISS: 'uiChrome.tour.dismiss',
  TOUR_DISMISS_DONE_ARIA: 'uiChrome.tour.dismissDoneAria',
  TOUR_DISMISS_ARIA: 'uiChrome.tour.dismissAria',
  TOUR_STEP_COMPLETED: 'uiChrome.tour.stepCompleted',
  PERSONA_EYEBROW: 'uiChrome.persona.eyebrow',
  PERSONA_HEADING: 'uiChrome.persona.heading',
  PERSONA_COLLAPSE: 'uiChrome.persona.collapse',
  PERSONA_EXPAND: 'uiChrome.persona.expand',
  PERSONA_SWITCHER_ARIA: 'uiChrome.persona.switcherAria',
  THEME_TOGGLE_DARK: 'uiChrome.theme.toggleDark',
  THEME_TOGGLE_LIGHT: 'uiChrome.theme.toggleLight',
  THEME_TOGGLE_ARIA: 'uiChrome.theme.toggleAria',
  GLOSSARY_HEADING: 'uiChrome.glossary.heading',
  GLOSSARY_NO_TERMS: 'uiChrome.glossary.noTerms',
  GLOSSARY_COLLAPSE: 'uiChrome.glossary.collapse',
  GLOSSARY_EXPAND: 'uiChrome.glossary.expand',
  SHELL_SKIP_LINK: 'uiChrome.shell.skipLink',
  SHELL_PERSONA_ARIA: 'uiChrome.shell.personaAria',
  SHELL_TOUR_ARIA: 'uiChrome.shell.tourAria',
  SHELL_GLOSSARY_HEADING: 'uiChrome.shell.glossaryHeading',
} as const);

/** Union of all canonical `@openwebclient/ui-chrome` chrome label keys. */
export type ChromeLabelKey = (typeof CHROME_LABEL_KEY)[keyof typeof CHROME_LABEL_KEY];

/** Ordered canonical chrome label keys for runtime guards and exhaustive tests. */
export const CHROME_LABEL_KEYS: readonly ChromeLabelKey[] = freezeEnumValues(CHROME_LABEL_KEY);

/** Runtime type guard checking whether a value is a canonical `ChromeLabelKey`. */
export const isChromeLabelKey = createEnumGuard(CHROME_LABEL_KEYS);

/** Optional translator callback for `@openwebclient/ui-chrome` chrome UI copy catalogs. */
export type ChromeCopyTranslator = (key: ChromeLabelKey) => string | undefined;

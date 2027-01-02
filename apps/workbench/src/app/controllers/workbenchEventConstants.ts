/** Canonical DOM event names bound by workbench event helper controllers. */
export const WORKBENCH_DOM_EVENT = /*#__PURE__*/ Object.freeze({
  CLICK: 'click',
  KEYDOWN: 'keydown',
  PAGESHOW: 'pageshow',
} as const);

/** Canonical DOM selectors queried by workbench filter, navigation, and delegation handlers. */
export const WORKBENCH_EVENT_SELECTOR = /*#__PURE__*/ Object.freeze({
  CATEGORY_BUTTON: 'button[data-category]',
  SCALE_BUTTON: 'button[data-scale]',
  NAV_PATH: '[data-nav-path]',
  COMIC_BUTTON: 'button[data-comic]',
  BROWSE_FILTERS: '#browse-filters',
  BROWSE_SCALE: '#browse-scale',
  COMIC_PICKER: '#comic-picker',
} as const);

/** Canonical `HTMLElement.dataset` property keys read by workbench delegated click handlers. */
export const WORKBENCH_DATASET_KEY = /*#__PURE__*/ Object.freeze({
  CATEGORY: 'category',
  SCALE: 'scale',
  NAV_PATH: 'navPath',
  COMIC: 'comic',
} as const);

/** Coupled `data-*` attribute, CSS selector, and `dataset` key for delegated event targets. */
export interface WorkbenchDataTarget {
  readonly attr: string;
  readonly selector: string;
  readonly datasetKey: string;
}

const toDatasetKey = (attr: string): string => {
  const bare = attr.startsWith('data-') ? attr.slice(5) : attr;
  return bare
    .split('-')
    .map((part, i) => (i === 0 ? part : `${part.charAt(0).toUpperCase()}${part.slice(1)}`))
    .join('');
};

const createDataTarget = (attr: string, tag = ''): WorkbenchDataTarget =>
  Object.freeze({
    attr,
    selector: `${tag}[${attr}]`,
    datasetKey: toDatasetKey(attr),
  });

/** Canonical window DOM event names bound by workbench event helper controllers. */
export const WORKBENCH_DOM_EVENT = /*#__PURE__*/ Object.freeze({
  KEYDOWN: 'keydown',
  PAGESHOW: 'pageshow',
} as const);

/** Canonical container element IDs queried by workbench event delegation handlers. */
export const WORKBENCH_ELEMENT_ID = /*#__PURE__*/ Object.freeze({
  BROWSE_FILTERS: 'browse-filters',
  BROWSE_SCALE: 'browse-scale',
  COMIC_PICKER: 'comic-picker',
} as const);

/** Coupled `data-*` targets queried and read by workbench delegated click handlers. */
export const WORKBENCH_DATA_TARGET = /*#__PURE__*/ Object.freeze({
  CATEGORY_BUTTON: createDataTarget('data-category', 'button'),
  SCALE_BUTTON: createDataTarget('data-scale', 'button'),
  NAV_PATH: createDataTarget('data-nav-path'),
  COMIC_BUTTON: createDataTarget('data-comic', 'button'),
} as const);

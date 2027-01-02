import { SBC_DATA_ATTRS } from '@openwebclient/ui-tokens/constants';

/** Canonical container element IDs queried by workbench routes and event delegation handlers. */
export const WORKBENCH_ELEMENT_ID = /*#__PURE__*/ Object.freeze({
  BROWSE_FILTERS: 'browse-filters',
  BROWSE_SCALE: 'browse-scale',
  COMIC_PICKER: 'comic-picker',
} as const);

/** Canonical `data-*` attribute names for workbench delegated click targets. */
export const WORKBENCH_DATA_ATTR = /*#__PURE__*/ Object.freeze({
  CATEGORY: 'data-category',
  SCALE: 'data-scale',
  NAV_PATH: SBC_DATA_ATTRS.NAV_PATH,
  COMIC: 'data-comic',
} as const);

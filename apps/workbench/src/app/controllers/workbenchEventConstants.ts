import { WORKBENCH_DATA_ATTR, WORKBENCH_ELEMENT_ID } from '../../shared/index.ts';

export { WORKBENCH_DATA_ATTR, WORKBENCH_ELEMENT_ID };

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
  PAGESHOW: 'pageshow',
} as const);

/** Coupled `data-*` targets queried and read by workbench delegated click handlers. */
export const WORKBENCH_DATA_TARGET = /*#__PURE__*/ Object.freeze({
  CATEGORY_BUTTON: createDataTarget(WORKBENCH_DATA_ATTR.CATEGORY, 'button'),
  SCALE_BUTTON: createDataTarget(WORKBENCH_DATA_ATTR.SCALE, 'button'),
  NAV_PATH: createDataTarget(WORKBENCH_DATA_ATTR.NAV_PATH),
  COMIC_BUTTON: createDataTarget(WORKBENCH_DATA_ATTR.COMIC, 'button'),
} as const);

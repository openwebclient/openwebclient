import { findNearestRectCandidate } from '@build-once-spa/math/geometry';
import type {
  SpatialCandidate,
  SpatialDirection,
  SpatialElementLike,
  SpatialNodeLike,
  SpatialRectLike,
} from './types.ts';

/** Weights perpendicular offset higher so 10-foot D-pad moves stay aligned within rows/columns. */
const DOM_ORTHOGONAL_PENALTY = 2.75;

const FOCUSABLE_SELECTOR =
  '[data-focusable], button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const isHiddenSubtree = (el: SpatialElementLike): boolean => {
  if (el.hidden || el.inert) return true;
  if (el.getAttribute?.('aria-hidden') === 'true') return true;

  if (typeof getComputedStyle === 'function' && typeof Element !== 'undefined' && el instanceof Element) {
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return true;
  }

  return false;
};

const listChildElements = (node: SpatialNodeLike): SpatialElementLike[] => {
  if ('children' in node && node.children) {
    const out: SpatialElementLike[] = [];
    for (let i = 0; i < node.children.length; i += 1) {
      const child = node.children[i];
      if (child) out.push(child);
    }
    return out;
  }
  return typeof node.querySelectorAll === 'function' ? Array.from(node.querySelectorAll('*')) : [];
};

/** Recursively collects visible, focusable Light-DOM and Shadow-DOM elements inside `root`. */
export const collectFocusableElements = (root: SpatialNodeLike | null | undefined): SpatialElementLike[] => {
  if (!root || typeof root.querySelectorAll !== 'function') return [];

  const results: SpatialElementLike[] = [];

  const walk = (node: SpatialNodeLike | null | undefined): void => {
    if (!node || typeof node.querySelectorAll !== 'function') return;

    const children = listChildElements(node);
    for (const el of children) {
      if (isHiddenSubtree(el)) continue;
      if (typeof el.matches === 'function' && el.matches(FOCUSABLE_SELECTOR)) results.push(el);
      if (el.shadowRoot) walk(el.shadowRoot);
      if (node.children) walk(el);
    }
  };

  walk(root);
  return results;
};

/** Finds the closest directional spatial focus candidate weighted to prefer row/column alignment. */
export const findNearestRectInDirection = (
  currentRect: SpatialRectLike | null | undefined,
  candidates: ReadonlyArray<SpatialCandidate>,
  direction: SpatialDirection | string,
): SpatialCandidate | null => {
  if (!currentRect || !Array.isArray(candidates) || candidates.length === 0) return null;
  return findNearestRectCandidate(currentRect, candidates, direction, {
    orthogonalPenalty: DOM_ORTHOGONAL_PENALTY,
    minPrimaryDelta: 1,
  });
};

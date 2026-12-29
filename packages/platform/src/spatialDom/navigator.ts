import type { EventBus } from '@openwebclient/data-types/runtime';
import { collectFocusableElements, findNearestRectInDirection } from './geometry.ts';
import type {
  SpatialCandidate,
  SpatialDirection,
  SpatialDomNavigator,
  SpatialElementLike,
  SpatialNodeLike,
} from './types.ts';

/** Creates a Shadow-DOM-aware 10-foot directional focus navigator with TV-safe scroll & overlay recovery. */
export const createSpatialDomNavigator = ({
  rootContainer,
  eventBus = null,
  scrollBehavior = 'auto',
}: {
  rootContainer?: SpatialNodeLike | null;
  eventBus?: EventBus | null;
  scrollBehavior?: 'auto' | 'smooth';
} = {}): SpatialDomNavigator => {
  let trapRoot: SpatialNodeLike | null = null;
  let activeElement: SpatialElementLike | null = null;

  const getCandidates = (): SpatialCandidate[] => {
    const scope = trapRoot || rootContainer;
    const candidates: SpatialCandidate[] = [];
    for (const el of collectFocusableElements(scope)) {
      if (typeof el.getBoundingClientRect === 'function') {
        candidates.push({ element: el, rect: el.getBoundingClientRect() });
      }
    }
    return candidates;
  };

  const focusElement = (el: SpatialElementLike | null | undefined): SpatialElementLike | null => {
    if (!el) return null;

    activeElement = el;
    if (typeof el.focus === 'function') el.focus();

    if (typeof el.scrollIntoView === 'function') {
      const pointerActive =
        typeof document !== 'undefined' && document.documentElement?.dataset?.['inputModality'] === 'pointer';

      try {
        el.scrollIntoView({ behavior: scrollBehavior, block: 'nearest', inline: pointerActive ? 'nearest' : 'center' });
      } catch {
        try {
          el.scrollIntoView(false);
        } catch {
          /* rfc-allow RFC-001-NO-EMPTY-CATCH: legacy TV WebView scrollIntoView fallback */
          activeElement = el;
        }
      }
    }

    if (eventBus) eventBus.emit('spatial:focus', { element: el });

    return el;
  };

  const resolveDeepActiveElement = (): SpatialElementLike | null => {
    if (typeof document === 'undefined') return activeElement;

    let current: Element | null = document.activeElement;
    while (current && current.shadowRoot && current.shadowRoot.activeElement) {
      current = current.shadowRoot.activeElement;
    }

    return current ?? activeElement;
  };

  const move = (direction: SpatialDirection | string): SpatialElementLike | null => {
    const candidates = getCandidates();
    const first = candidates[0];
    if (!first) return null;

    const focused = resolveDeepActiveElement();
    const current = focused ? candidates.find((c) => c.element === focused) : undefined;
    if (!current) return focusElement(first.element);

    const others = candidates.filter((c) => c.element !== current.element);
    const next = findNearestRectInDirection(current.rect, others, direction);

    return next ? focusElement(next.element) : current.element;
  };

  const recoverFocus = (): SpatialElementLike | null => {
    const candidates = getCandidates();
    if (activeElement && activeElement.isConnected !== false) {
      const stillPresent = candidates.find((c) => c.element === activeElement);
      if (stillPresent) return focusElement(stillPresent.element);
    }

    const first = candidates[0];
    return first ? focusElement(first.element) : null;
  };

  return Object.freeze({
    move,
    focusElement,
    setFocusTrap(containerOrNull: SpatialNodeLike | null | undefined) {
      trapRoot = containerOrNull || null;
    },
    getActiveElement: () => activeElement,
    recoverFocus,
    getCandidates,
  });
};

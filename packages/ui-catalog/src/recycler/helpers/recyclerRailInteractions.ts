import {
  asInteractiveElement,
  isKeyboardEventLike,
  readRecordBoolean,
  readRecordNumber,
  resolveEventOrigin,
  type DomControlLike,
} from '@openwebclient/ui-kit/dom-utils';
import type { RailController } from './recyclerRailController.ts';
import { nextRailIndex, wheelDelta } from './recyclerRailGeometry.ts';

const KEYS = new Set(['ArrowLeft', 'ArrowRight', 'Home', 'End']);
type InteractiveNode = HTMLElement & DomControlLike;

/** Logical focus target preserved across virtualized rail re-renders. */
export type RailFocusTarget =
  | { readonly kind: 'card'; readonly index: number }
  | { readonly kind: 'nav'; readonly dir: -1 | 1 }
  | { readonly kind: 'viewport' };

function findNode(root: ShadowRoot, selector: string, attr: string, value: string): InteractiveNode | null {
  for (const node of root.querySelectorAll(selector)) {
    if (node.getAttribute(attr) === value) return asInteractiveElement(node);
  }
  return null;
}

/** Applies focus to a rendered rail card, control, or viewport target. */
export function focusRail(root: ShadowRoot, target: RailFocusTarget | null): void {
  if (!target) return;

  let node: InteractiveNode | null;
  if (target.kind === 'viewport') node = asInteractiveElement(root.querySelector('.viewport'));
  else if (target.kind === 'card') node = findNode(root, '.card', 'data-index', String(target.index));
  else {
    node = findNode(root, '.rail-nav', 'data-scroll', String(target.dir));
    if (!node || node.disabled) node = findNode(root, '.rail-nav', 'data-scroll', String(-target.dir));
  }

  if (!node && target.kind === 'card') node = asInteractiveElement(root.querySelector('.viewport'));
  node?.focus?.();
}

/** Describes the currently focused rail control so a re-render can restore focus. */
export function captureRailFocus(root: ShadowRoot): RailFocusTarget | null {
  const el = asInteractiveElement(Reflect.get(root, 'activeElement'));
  if (!el) return null;

  if (el.classList.contains('card')) {
    const index = Number(el.getAttribute('data-index'));
    return Number.isFinite(index) ? { kind: 'card', index } : null;
  }

  if (el.classList.contains('rail-nav')) {
    const dir = Number(el.getAttribute('data-scroll'));
    return dir === -1 || dir === 1 ? { kind: 'nav', dir } : null;
  }
  return el.classList.contains('viewport') ? { kind: 'viewport' } : null;
}

function handleNav(root: ShadowRoot, rail: RailController, direction: number): void {
  const vw = rail.measure(root.querySelector('.viewport'));
  const step = Math.max(rail.width, vw - rail.width);
  const dir: -1 | 1 = direction < 0 ? -1 : 1;
  const target: RailFocusTarget = { kind: 'nav', dir };
  rail.scrollBy(root, dir * step, vw, target);
}

function handleScroll(root: ShadowRoot, rail: RailController, vp: Element): void {
  const raw = readRecordNumber(vp, 'scrollLeft');
  if (raw === undefined) return;
  rail.scrollTo(root, raw, rail.measure(vp));
}

function handleWheel(root: ShadowRoot, rail: RailController, event: Event): void {
  const vw = rail.measure(root.querySelector('.viewport'));
  const dx = readRecordNumber(event, 'deltaX') ?? 0;
  const dy = readRecordNumber(event, 'deltaY') ?? 0;
  const mode = readRecordNumber(event, 'deltaMode') ?? 0;
  const shift = readRecordBoolean(event, 'shiftKey') ?? false;
  const delta = wheelDelta(dx, dy, mode, shift, vw);

  if (!rail.scrollBy(root, delta, vw)) return;
  event.preventDefault?.();
  event.stopPropagation?.();
}

function handleKey(root: ShadowRoot, rail: RailController, event: Event): void {
  const key: unknown = event;
  if (!isKeyboardEventLike(key) || key.defaultPrevented || !KEYS.has(key.key)) return;
  if (key.ctrlKey || key.metaKey || key.altKey || rail.items.length === 0) return;

  const origin = resolveEventOrigin(key);
  if (!origin || origin.classList.contains('rail-nav')) return;
  const isCard = origin.classList.contains('card');
  if (!isCard && !origin.classList.contains('viewport') && origin.tagName !== 'SECTION') return;

  const rawIndex = Number(origin.getAttribute('data-index'));
  const current = isCard && Number.isFinite(rawIndex) ? rawIndex : rail.anchorIndex();
  const next = nextRailIndex(key.key, current, rail.items.length);
  if (next === null) return;

  key.preventDefault?.();
  key.stopPropagation?.();
  rail.focusItem(root, next, rail.measure(root.querySelector('.viewport')));
}

/** Binds delegated scroll, wheel, keyboard, control, and card interaction listeners. */
export function bindRailInteractions(root: ShadowRoot, rail: RailController): void {
  const onKey = (event: Event): void => handleKey(root, rail, event);
  const onWheel = (event: Event): void => handleWheel(root, rail, event);
  const opts = { passive: false };
  const vp = root.querySelector('.viewport');
  if (vp) {
    Reflect.set(vp, 'scrollLeft', rail.scroll);
    vp.addEventListener('scroll', () => handleScroll(root, rail, vp));
    vp.addEventListener('keydown', onKey);
    vp.addEventListener('wheel', onWheel, opts);
  }

  const section = root.querySelector('section');
  if (section) section.addEventListener('keydown', onKey);

  root.querySelectorAll('.rail-nav').forEach((btn) => {
    btn.addEventListener('click', () => handleNav(root, rail, Number(btn.getAttribute('data-scroll') || '1')));
  });

  root.querySelectorAll('.card').forEach((btn) => {
    btn.addEventListener('click', () => rail.select(btn.getAttribute('data-id')));
    btn.addEventListener('keydown', onKey);
    btn.addEventListener('wheel', onWheel, opts);
  });
}

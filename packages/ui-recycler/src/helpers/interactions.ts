import {
  asInteractiveElement as el,
  isKeyboardEventLike as kb,
  readRecordBoolean as bool,
  readRecordNumber as num,
} from '@openwebclient/ui-kit/dom-utils';

import {
  isRecyclerNavKey,
  RECYCLER_DATA_ATTR,
  RECYCLER_FOCUS_KIND,
  RECYCLER_NAV_KEY,
  type RecyclerFocusKind,
} from './enums.ts';

/** Logical focus target preserved across virtualized rail re-renders. */
export type Focus = { readonly k: RecyclerFocusKind; readonly i: number };

interface RailView {
  readonly it: ReadonlyArray<unknown>;
  readonly w: number;
  x: number;
  vw(): number;
  at(): number;
  to(root: ShadowRoot, next: number, vw: number, focus?: Focus): boolean;
  foc(root: ShadowRoot, index: number, vw: number): void;
  p(id: string | null): void;
}

/** Applies focus to a rendered rail card or scroll control target. */
export const focus = (root: ShadowRoot, t: Focus | null): void => {
  if (!t) return;
  const sel = t.k === RECYCLER_FOCUS_KIND.CARD ? `button[${RECYCLER_DATA_ATTR.INDEX}="${t.i}"]` : `button[${RECYCLER_DATA_ATTR.SCROLL}="${t.i}"]`;
  let node = root.querySelector(sel);
  if (t.k === RECYCLER_FOCUS_KIND.NAV && node && el(node)?.disabled) node = root.querySelector(`button[${RECYCLER_DATA_ATTR.SCROLL}="${-t.i}"]`);
  el(node)?.focus?.();
};

const wheel = (r: ShadowRoot, c: RailView, e: Event): void => {
  const w = c.vw();
  const m = num(e, 'deltaMode') ?? 0;
  const f = m === 1 ? 16 : m === 2 ? Math.max(1, w) : 1;

  const x = (num(e, 'deltaX') ?? 0) * f;
  const y = (num(e, 'deltaY') ?? 0) * f;
  const shift = bool(e, 'shiftKey');
  const isHorizontal = Math.abs(x) > Math.abs(y);

  // Preserve vertical trackpad page scrolling unless Shift+wheel or horizontal swipe
  if (!shift && !isHorizontal) return;

  const d = shift && Math.abs(y) >= Math.abs(x) ? y : x;
  if (d === 0 || !c.to(r, c.x + d, w)) return;
  e.preventDefault?.();
  e.stopPropagation?.();
};

const key = (r: ShadowRoot, c: RailView, e: Event): void => {
  const ev: unknown = e;
  if (!kb(ev)) return;
  const k = ev.key;
  if (!isRecyclerNavKey(k) || ev.ctrlKey || ev.metaKey || ev.altKey || c.it.length === 0) return;

  const o = el(Reflect.get(ev, 'target'));
  if (!o) return;
  const card = o.classList.contains('card');
  if (!card && !o.classList.contains('viewport')) return;

  const raw = Number(o.getAttribute(RECYCLER_DATA_ATTR.INDEX));
  const total = c.it.length;
  const cur = card && Number.isFinite(raw) ? raw : c.at();
  const next = k === RECYCLER_NAV_KEY.HOME ? 0 : k === RECYCLER_NAV_KEY.END ? total - 1 : Math.min(total - 1, Math.max(0, cur + (k === RECYCLER_NAV_KEY.ARROW_RIGHT ? 1 : -1)));

  ev.preventDefault?.();
  ev.stopPropagation?.();
  c.foc(r, next, c.vw());
};

/** Binds delegated scroll, wheel, keyboard, control, and card interaction listeners. */
export const bind = (root: ShadowRoot, rail: RailView): void => {
  const onKey = (e: Event): void => key(root, rail, e);
  const onWheel = (e: Event): void => wheel(root, rail, e);
  const opts = { passive: false };

  const vp = root.querySelector('.viewport');
  if (vp) {
    Reflect.set(vp, 'scrollLeft', rail.x);
    vp.addEventListener('scroll', () => {
      const x = num(vp, 'scrollLeft');
      if (x !== undefined) rail.to(root, x, rail.vw());
    });
    vp.addEventListener('keydown', onKey);
    vp.addEventListener('wheel', onWheel, opts);
  }

  root.querySelectorAll('.rail-nav').forEach((btn) => {
    btn.addEventListener('click', () => {
      const w = rail.vw();
      const d = Number(btn.getAttribute(RECYCLER_DATA_ATTR.SCROLL)) < 0 ? -1 : 1;
      rail.to(root, rail.x + d * Math.max(rail.w, w - rail.w), w, { k: RECYCLER_FOCUS_KIND.NAV, i: d });
    });
  });

  root.querySelectorAll('.card').forEach((btn) => {
    btn.addEventListener('click', () => rail.p(btn.getAttribute(RECYCLER_DATA_ATTR.ID)));
    btn.addEventListener('keydown', onKey);
  });
};

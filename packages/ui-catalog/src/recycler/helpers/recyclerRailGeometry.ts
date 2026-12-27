import { computeVirtualWindow, type VirtualWindow } from '../computeVirtualWindow.ts';

/** Pixel fallback used when a rail viewport has not been laid out yet (SSR/unit tests). */
export const FALLBACK_WIDTH = 1080;

/** Disabled-state contract for the previous/next horizontal rail controls. */
export interface RailBounds {
  readonly leftDisabled: boolean;
  readonly rightDisabled: boolean;
}

function num(value: number, fallback = 0): number {
  return Number.isFinite(value) ? value : fallback;
}

/** Computes the virtualized rail window with the standard overscan buffer. */
export function railWindow(total: number, width: number, vw: number, scroll: number): VirtualWindow {
  return computeVirtualWindow({ totalItems: total, itemSize: width, viewportSize: vw, scrollOffset: scroll, overscan: 2 });
}

/** Clamps a horizontal scroll offset to the valid `[0, maxScroll]` rail range. */
export function clampRail(scroll: number, max: number): number {
  return Math.min(Math.max(0, num(max)), Math.max(0, num(scroll)));
}

/** Computes the maximum horizontal scroll offset for the item count and viewport width. */
export function railMaxScroll(totalItems: number, width: number, vw: number): number {
  const total = Math.max(0, Math.floor(num(totalItems)));
  const itemPx = Math.max(1, num(width, 212));
  const viewportPx = Math.max(1, num(vw, FALLBACK_WIDTH));
  return Math.max(0, total * itemPx - viewportPx);
}

/** Resolves left/right control disabled states at the rail scroll bounds. */
export function railBounds(scroll: number, max: number): RailBounds {
  const limit = Math.max(0, num(max));
  const current = clampRail(scroll, limit);
  const overflow = limit > 0.5;
  return { leftDisabled: !overflow || current <= 0.5, rightDisabled: !overflow || current >= limit - 0.5 };
}

/** Resolves the next logical item index for Arrow/Home/End keyboard navigation. */
export function nextRailIndex(key: string, index: number, total: number): number | null {
  if (total <= 0) return null;
  if (key === 'Home') return 0;
  if (key === 'End') return total - 1;
  const current = Math.min(total - 1, Math.max(0, Math.floor(num(index))));

  if (key === 'ArrowRight') return Math.min(total - 1, current + 1);
  if (key === 'ArrowLeft') return Math.max(0, current - 1);
  return null;
}

/** Resolves the scroll offset needed to reveal one item fully inside the viewport. */
export function indexScroll(index: number, width: number, vw: number, scroll: number, max: number): number {
  const itemPx = Math.max(1, num(width, 232));
  const viewportPx = Math.max(itemPx, num(vw, FALLBACK_WIDTH));
  const current = clampRail(scroll, max);

  const start = Math.max(0, Math.floor(num(index))) * itemPx;
  const end = start + itemPx;
  if (start < current) return clampRail(start, max);
  if (end > current + viewportPx) return clampRail(end - viewportPx, max);
  return current;
}

/** Converts wheel deltas into one horizontal rail delta, honoring Shift+wheel and delta modes. */
export function wheelDelta(dx: number, dy: number, mode: number, shift: boolean, vw: number): number {
  const factor = mode === 1 ? 16 : mode === 2 ? Math.max(1, num(vw)) : 1;
  const horizontal = num(dx) * factor;
  const vertical = num(dy) * factor;
  if (shift && Math.abs(vertical) >= Math.abs(horizontal)) return vertical;
  return Math.abs(horizontal) >= Math.abs(vertical) ? horizontal : vertical;
}

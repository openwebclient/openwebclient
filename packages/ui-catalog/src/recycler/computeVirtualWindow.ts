import { computeVirtualWindowRange } from '@build-once-spa/math/scroll';

/** Viewport geometry and scroll offset inputs (in pixels) for virtual rail windowing. */
export interface ComputeVirtualWindowOptions {
  totalItems?: number;
  itemSize?: number;
  viewportSize?: number;
  scrollOffset?: number;
  overscan?: number;
}

/** Computed visible item index bounds and pixel track offsets for a virtualized rail. */
export interface VirtualWindow {
  startIndex: number;
  endIndex: number;
  visibleCount: number;
  offsetPx: number;
  totalWidthPx: number;
}

export const computeVirtualWindow = (options: ComputeVirtualWindowOptions = {}): VirtualWindow => {
  const range = computeVirtualWindowRange(options);
  return {
    startIndex: range.startIndex,
    endIndex: range.endIndex,
    visibleCount: range.visibleCount,
    offsetPx: range.offsetPx,
    totalWidthPx: range.totalSizePx,
  };
};

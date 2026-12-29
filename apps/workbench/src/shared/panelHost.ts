import type { WorkbenchViewId, WorkbenchViewRenderContext } from './types/index.ts';

/** Resolves the `.panel` host element for `viewId` from `WorkbenchViewRenderContext`. */
export const resolvePanelHost = (
  ctx: WorkbenchViewRenderContext,
  viewId: WorkbenchViewId,
): HTMLElement | null =>
  ctx.els.panels.find((panel) => panel.dataset['panel'] === viewId) ?? null;

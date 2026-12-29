import type { AppViewId } from '@openwebclient/app-kit/routing';
import type { WorkbenchViewRenderContext } from './types/index.ts';

/** Resolves the active dynamic view host container for `viewId`. */
export const resolvePanelHost = (
  ctx: WorkbenchViewRenderContext,
  _viewId: AppViewId,
): HTMLElement | null => ctx.viewHost;

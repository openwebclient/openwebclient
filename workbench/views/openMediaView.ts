import type { WorkbenchViewRenderContext } from './types.ts';

/** Hydrates `/open-media` `<sbc-source-launcher>` with the active `DeviceContext` and `EventBus`. */
export function renderOpenMediaView(ctx: WorkbenchViewRenderContext): void {
  const launcher = ctx.els.sourceLauncherEl;
  if (!launcher) return;
  launcher.deviceContext = ctx.deviceContext;
  launcher.eventBus = ctx.eventBus;
}

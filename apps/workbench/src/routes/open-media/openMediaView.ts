import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Hydrates `/open-media` `<sbc-source-launcher>` with the active `DeviceContext` and `EventBus`. */
export const renderOpenMediaView = (ctx: WorkbenchViewRenderContext): void => {
  const launcher = ctx.els.sourceLauncherEl;
  if (!launcher) return;
  launcher.deviceContext = ctx.deviceContext;
  launcher.eventBus = ctx.eventBus;
};

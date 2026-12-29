import { renderSharedOpenMediaView } from '@openwebclient/app-kit/views';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Hydrates `/open-media` `<sbc-source-launcher>` with the active `DeviceContext` and `EventBus`. */
export const renderOpenMediaView = (ctx: WorkbenchViewRenderContext): void => {
  renderSharedOpenMediaView({
    launcherEl: ctx.els.sourceLauncherEl,
    deviceContext: ctx.deviceContext,
    eventBus: ctx.eventBus,
  });
};

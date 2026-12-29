import { renderSharedLiveTvView } from '@openwebclient/app-kit/views';
import { initWorkbenchLiveTv } from '../../features/live-tv/index.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

const seededGuides = new WeakSet<object>();

/** Seeds and renders the `/live-tv` IPTV guide once per mounted `<sbc-live-tv-guide>` host. */
export const renderLiveTvView = (ctx: WorkbenchViewRenderContext): void => {
  renderSharedLiveTvView({
    guideEl: ctx.els.liveTvGuideEl,
    seededGuides,
    initGuide: initWorkbenchLiveTv,
  });
};

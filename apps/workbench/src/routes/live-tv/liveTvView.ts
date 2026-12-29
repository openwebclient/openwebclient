import { initWorkbenchLiveTv } from '../../features/live-tv/index.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

const seededGuides = new WeakSet<object>();

/** Seeds and renders the `/live-tv` IPTV guide once per mounted `<sbc-live-tv-guide>` host. */
export const renderLiveTvView = (ctx: WorkbenchViewRenderContext): void => {
  const guide = ctx.els.liveTvGuideEl;
  if (!guide || seededGuides.has(guide)) return;
  seededGuides.add(guide);
  initWorkbenchLiveTv(guide);
};

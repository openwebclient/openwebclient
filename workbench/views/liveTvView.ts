import { initWorkbenchLiveTv } from '../panels/workbenchPanelHelpers.ts';
import type { WorkbenchViewRenderContext } from './types.ts';

const seededGuides = new WeakSet<object>();

/** Seeds and renders the `/live-tv` IPTV guide once per mounted `<sbc-live-tv-guide>` host. */
export function renderLiveTvView(ctx: WorkbenchViewRenderContext): void {
  const guide = ctx.els.liveTvGuideEl;
  if (!guide || seededGuides.has(guide)) return;
  seededGuides.add(guide);
  initWorkbenchLiveTv(guide);
}

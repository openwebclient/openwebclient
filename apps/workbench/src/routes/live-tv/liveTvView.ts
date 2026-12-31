import { ensureSharedChildEl, renderSharedPanelHeader } from '@openwebclient/app-kit/views/dom';
import { renderSharedLiveTvView } from '@openwebclient/app-kit/views/media';
import type { SbcLiveTvGuide } from '@openwebclient/ui-player-chrome';
import { initWorkbenchLiveTv } from '../../features/live-tv/index.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

const seededGuides = new WeakSet<object>();

/** Renders the `/live-tv` IPTV guide and `.m3u` playlist launcher view. */
export const renderLiveTvView = (ctx: WorkbenchViewRenderContext): void => {
  const host = ctx.viewHost;
  if (!host) return;
  renderSharedPanelHeader(
    host,
    'Live TV & Public IPTV Broadcasts',
    'Tune verified 24/7 live HLS IPTV channels or import any public .m3u playlist.',
  );
  const guideEl = ensureSharedChildEl<SbcLiveTvGuide>(host, '#live-tv-guide', 'sbc-live-tv-guide', (el) => {
    el.id = 'live-tv-guide';
  });
  renderSharedLiveTvView({ guideEl, seededGuides, initGuide: initWorkbenchLiveTv });
};

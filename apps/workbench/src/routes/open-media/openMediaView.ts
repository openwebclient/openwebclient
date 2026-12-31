import { ensureSharedChildEl, renderSharedPanelHeader } from '@openwebclient/app-kit/views/dom';
import { renderSharedOpenMediaView } from '@openwebclient/app-kit/views/media';
import type { SbcSourceLauncher } from '@openwebclient/ui-player-chrome';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

/** Renders the `/open-media` universal local and network stream launcher view. */
export const renderOpenMediaView = (ctx: WorkbenchViewRenderContext): void => {
  const host = ctx.viewHost;
  if (!host) return;
  renderSharedPanelHeader(
    host,
    'Open Media (Universal Local & Network Player)',
    'Play local video/audio & subtitle files directly from your machine, or open HLS/DASH/MP4/gateway streams natively.',
  );
  const launcherEl = ensureSharedChildEl<SbcSourceLauncher>(host, '#source-launcher', SBC_TAGS.SOURCE_LAUNCHER, (el) => {
    el.id = 'source-launcher';
  });
  renderSharedOpenMediaView({ launcherEl, deviceContext: ctx.deviceContext, eventBus: ctx.eventBus });
};

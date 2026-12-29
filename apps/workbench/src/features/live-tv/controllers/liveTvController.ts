import { DEFAULT_EPG, DEFAULT_LIVE_CHANNELS } from '@openwebclient/backend-mock';
import type { SbcLiveTvGuide } from '@openwebclient/ui-player-chrome';

/** Seeds `<sbc-live-tv-guide>` with verified 24/7 live IPTV channels and EPG rows. */
export const initWorkbenchLiveTv = (guide: SbcLiveTvGuide | null): void => {
  if (!guide) return;

  guide.channels = DEFAULT_LIVE_CHANNELS.map((c) => ({
    id: String(c.id ?? ''),
    title: String(c.title ?? 'Live IPTV'),
    streamUrl: String(c['streamUrl'] ?? ''),
    group: Array.isArray(c.genres) ? c.genres.join(' · ') : 'Live IPTV',
  }));
  guide.programs = [...DEFAULT_EPG];
};

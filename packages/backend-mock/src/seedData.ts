import type { RawMediaItemInput } from '@openwebclient/backend-contract/contract';
import { SCIFI_008_SERIES_ITEM } from './seed/anchorScifiSeries.ts';
import { ANCHOR_SEED_ITEMS } from './seed/anchorSeedItems.ts';
import { EXPANDED_DEMO_CATALOG } from './seed/expandedDemoCatalog.ts';

export { SCIFI_008_SERIES_ITEM };

export {
  DEFAULT_EPG,
  DEFAULT_LIVE_CHANNELS,
  LIVE_IPTV_STREAMS,
  OPEN_REFERENCE_STREAMS,
  OPEN_REFERENCE_STREAM_CATALOG,
  buildSampleWebVtt,
  type EpgProgram,
} from './streamCatalog.ts';

/** Open-source & public-domain 108-item multi-genre demo catalog for UI/UX, load testing, and client demos. */
export const DEFAULT_SEED_ITEMS: ReadonlyArray<RawMediaItemInput> = Object.freeze([
  ...ANCHOR_SEED_ITEMS,
  ...EXPANDED_DEMO_CATALOG,
]);

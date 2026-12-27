import {
  buildCinemaArtworkDataUri,
  createInMemoryBackendAdapter,
  DEFAULT_LIVE_CHANNELS,
  OPEN_REFERENCE_STREAM_CATALOG,
  type ProfileRecord,
} from '#src/index.js';
import { SAMPLE_ITEMS, type WorkbenchSampleItem } from '../sampleItems.ts';
import { OTT_BASE_ITEMS } from './backendOttItems.ts';

/** Resolved catalog, profile, and metadata snapshot loaded from the active workbench DI backend. */
export interface WorkbenchBackendSnapshot {
  readonly flavor: 'jellyfin' | 'ott';
  readonly backendId: string;
  readonly label: string;
  readonly items: ReadonlyArray<WorkbenchSampleItem>;
  readonly profiles: ReadonlyArray<ProfileRecord>;
  readonly capabilitiesSummary: string;
}

function normalizeFormat(raw: unknown): 'dash' | 'hls' | 'direct' {
  const s = String(raw ?? 'dash');
  return s === 'hls' || s === 'direct' ? s : 'dash';
}

const LIVE_WORKBENCH_ITEMS: ReadonlyArray<WorkbenchSampleItem> = Object.freeze(
  DEFAULT_LIVE_CHANNELS.map((ch, idx) => ({
    id: String(ch.id ?? `live-${idx}`),
    title: String(ch.title ?? 'Live Channel'),
    kind: 'LIVE',
    category: 'live' as const,
    rating: String(ch.rating ?? 'PG'),
    year: 2026,
    durationSec: 0,
    durationLabel: 'LIVE',
    isLive: true,
    streamUrl: String(ch['streamUrl'] ?? OPEN_REFERENCE_STREAM_CATALOG.angelOne.url),
    streamFormat: normalizeFormat(ch['streamFormat']),
    posterUrl: typeof ch.posterUrl === 'string' ? ch.posterUrl : buildCinemaArtworkDataUri('live'),
    backdropUrl: typeof ch.backdropUrl === 'string' ? ch.backdropUrl : buildCinemaArtworkDataUri('live'),
    synopsis: '24/7 linear open-source broadcast channel with instant live-edge playback.',
  })),
);

const JELLYFIN_ITEMS: ReadonlyArray<WorkbenchSampleItem> = Object.freeze([
  ...SAMPLE_ITEMS,
  ...LIVE_WORKBENCH_ITEMS.slice(0, 2),
]);

const OTT_ITEMS: ReadonlyArray<WorkbenchSampleItem> = Object.freeze([
  ...OTT_BASE_ITEMS,
  ...LIVE_WORKBENCH_ITEMS.slice(2),
]);

/** Loads a live DI backend snapshot (`jellyfin` or `ott`) with 12+ distinct multi-stream items. */
export async function loadWorkbenchBackendSnapshot(
  flavor: string,
): Promise<WorkbenchBackendSnapshot> {
  const normalized: 'jellyfin' | 'ott' = flavor === 'ott' ? 'ott' : 'jellyfin';
  const seed = normalized === 'jellyfin' ? JELLYFIN_ITEMS : OTT_ITEMS;
  const adapter = createInMemoryBackendAdapter({
    flavor: normalized === 'jellyfin' ? 'jellyfin' : 'streaming-ott',
    items: seed,
  });

  const profiles = await adapter.profiles.list();
  const capabilitiesSummary =
    normalized === 'jellyfin'
      ? 'Jellyfin Server DI · DirectPlay · SyncPlay · Live TV'
      : 'Streaming OTT DI · SVOD Leases · Multi-Profile · SSAI';

  return Object.freeze({
    flavor: normalized,
    backendId: adapter.id,
    label: adapter.label,
    items: seed,
    profiles: profiles.length > 0 ? profiles : [{ id: 'p-1', name: 'Primary', maturity: 'All Ages' }],
    capabilitiesSummary,
  });
}

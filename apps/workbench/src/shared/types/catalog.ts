import type { SkipSegment } from '@openwebclient/data-types/media';

/** Cross-layer catalog item contract consumed by workbench routes, features, and shared selectors. */
export interface WorkbenchSampleItem {
  id: string;
  title: string;
  kind: string;
  category: 'anime' | 'combat' | 'scifi' | 'noir' | 'documentary' | 'music' | 'sports' | 'live';
  rating: string;
  year: number;
  durationSec: number;
  durationLabel: string;
  isLive?: boolean;
  hasEmbeddedSubtitles?: boolean;
  streamUrl: string;
  streamFormat: 'dash' | 'hls' | 'direct';
  posterUrl?: string;
  backdropUrl?: string;
  previewUrl?: string;
  progressPct?: number;
  synopsis: string;
  skipSegments?: SkipSegment[];
  [key: string]: unknown;
}

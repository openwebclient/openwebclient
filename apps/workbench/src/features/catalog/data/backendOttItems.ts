import type { SkipSegment } from '@openwebclient/data-types/media';
import { buildCinemaArtworkDataUri, OPEN_REFERENCE_STREAM_CATALOG } from '@openwebclient/backend-mock';
import type { WorkbenchSampleItem } from './sampleItems.ts';

interface OttBaseInput {
  id: string;
  title: string;
  kind: string;
  category: WorkbenchSampleItem['category'];
  rating: string;
  year: number;
  durationSec: number;
  durationLabel: string;
  stream: keyof typeof OPEN_REFERENCE_STREAM_CATALOG;
  art: Parameters<typeof buildCinemaArtworkDataUri>[0];
  preview?: keyof typeof OPEN_REFERENCE_STREAM_CATALOG;
  progressPct?: number;
  synopsis: string;
  skipSegments?: SkipSegment[];
}

const ottEntry = ({ stream, art, preview, ...rest }: OttBaseInput): WorkbenchSampleItem => {
  const ref = OPEN_REFERENCE_STREAM_CATALOG[stream];
  const artwork = buildCinemaArtworkDataUri(art);
  return {
    ...rest,
    streamUrl: ref.url,
    streamFormat: ref.format,
    posterUrl: artwork,
    backdropUrl: artwork,
    ...(preview ? { previewUrl: OPEN_REFERENCE_STREAM_CATALOG[preview].url } : {}),
  };
};

export const OTT_BASE_ITEMS: ReadonlyArray<WorkbenchSampleItem> = Object.freeze([
  ottEntry({
    id: 'ott-sintel', title: 'Sintel — Simulcast Director Cut (Open Anime)', kind: 'ANIME SIMULCAST',
    category: 'anime', rating: 'PG-13', year: 2026, durationSec: 888, durationLabel: '15m',
    stream: 'sintel', art: 'sintel', preview: 'elephantsDream', progressPct: 18,
    synopsis: 'Streaming OTT premiere demonstrating JWT bearer auth, concurrency leases, and multi-track MPEG-DASH anime playback.',
    skipSegments: [{ label: 'Opening', startSec: 15, endSec: 65 }],
  }),
  ottEntry({
    id: 'ott-superman', title: 'Fleischer Action Anthology: Man of Tomorrow', kind: 'CLASSIC ANIME',
    category: 'anime', rating: 'PG', year: 1941, durationSec: 620, durationLabel: '10m',
    stream: 'superman1941', art: 'fleischer',
    synopsis: 'Restored public-domain 1941 action classic showcasing hand-drawn combat choreography.',
  }),
  ottEntry({
    id: 'ott-boxing-louis', title: 'Heavyweight Legends: The Joe Louis Story', kind: 'BOXING PPV ARCHIVE',
    category: 'combat', rating: 'PG', year: 1953, durationSec: 5280, durationLabel: '88m',
    stream: 'joeLouis', art: 'boxing',
    synopsis: 'Classic public-domain championship boxing retrospective featuring archival heavyweight bouts.',
  }),
  ottEntry({
    id: 'ott-combat-grappling', title: 'Combat Arena: Championship Grappling & Takedowns', kind: 'MMA / GRAPPLING',
    category: 'combat', rating: 'PG', year: 2022, durationSec: 3600, durationLabel: '60m',
    stream: 'combatWrestling', art: 'grappling',
    synopsis: 'Full Creative Commons combat grappling dual meet featuring high-pace takedowns and scrambles.',
  }),
  ottEntry({
    id: 'ott-sparring', title: 'Sweet Science: Ringside Boxing Sparring', kind: 'BOXING TRAINING',
    category: 'combat', rating: 'PG', year: 2024, durationSec: 1840, durationLabel: '31m',
    stream: 'boxingSparring', art: 'sparring',
    synopsis: 'Open ringside sparring footage highlighting inside-pocket combinations and ring craft.',
  }),
  ottEntry({
    id: 'ott-tos', title: 'Tears of Steel — Cyberpunk Mecha Uprising', kind: 'SCI-FI ORIGINAL',
    category: 'scifi', rating: 'PG-13', year: 2025, durationSec: 734, durationLabel: '12m',
    stream: 'tearsOfSteel', art: 'cyberpunk',
    synopsis: 'CC-BY cyberpunk sci-fi action film streamed in adaptive MPEG-DASH with TTML/WebVTT captions.',
  }),
  ottEntry({
    id: 'ott-elephants', title: 'Elephants Dream — Biomechanical Labyrinth', kind: 'ANIME FEATURE',
    category: 'anime', rating: 'PG', year: 2025, durationSec: 653, durationLabel: '11m',
    stream: 'elephantsDream', art: 'clockwork',
    synopsis: 'Surreal CC-BY animated sci-fi feature inside an endless clockwork machine.',
  }),
  ottEntry({
    id: 'ott-bbb-hls', title: 'Big Buck Bunny — High-Motion Action (HLS)', kind: 'ANIME COMEDY',
    category: 'anime', rating: 'G', year: 2025, durationSec: 596, durationLabel: '10m',
    stream: 'bigBuckBunnyHls', art: 'forest',
    synopsis: 'High-motion adaptive HLS comedy showdown for benchmarking smooth 60fps playback.',
  }),
  ottEntry({
    id: 'ott-angel-one', title: 'Angel One — Galactic Federation Dispatch', kind: 'SCI-FI SERIES',
    category: 'scifi', rating: 'PG', year: 2026, durationSec: 1200, durationLabel: '20m',
    stream: 'angelOne', art: 'space',
    synopsis: 'Multi-language space drama reference stream for testing live subtitle and audio-track selection.',
  }),
  ottEntry({
    id: 'ott-helio', title: 'Heliocentrism — Deep Space Optics Documentary', kind: 'DOCUMENTARY',
    category: 'documentary', rating: 'G', year: 2026, durationSec: 2100, durationLabel: '35m',
    stream: 'heliocentrism', art: 'optics',
    synopsis: 'Open science documentary examining planetary mechanics and adaptive video telemetry.',
  }),
]);

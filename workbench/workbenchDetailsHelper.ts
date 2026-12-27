import type { ContentDetailsItem, ContentEpisodeLike } from '../src/index.ts';
import type { WorkbenchSampleItem } from './sampleItems.ts';

const CATEGORY_LABELS: Readonly<Record<string, string>> = Object.freeze({
  anime: 'Open Anime & Classic Animation',
  combat: 'Classic Boxing & Combat Sports',
  scifi: 'Sci-Fi & Cyberpunk Cinema',
  noir: 'Classic Cinema & Film Noir',
  documentary: 'Space, Science & Nature Documentaries',
  music: 'Concerts & Music',
  sports: 'Sports Arena',
  live: 'Live Broadcasts',
});

function buildSeriesEpisodes(item: WorkbenchSampleItem): ContentEpisodeLike[] {
  return [
    {
      id: `${item.id}-s1e1`,
      title: `${item.title} — Episode 1: Opening Arc`,
      episodeNumber: 1,
      durationLabel: item.durationLabel || '24m',
      watched: (item.progressPct ?? 0) >= 90,
      progressPct: item.progressPct ?? 0,
    },
    {
      id: `${item.id}-s1e2`,
      title: `${item.title} — Episode 2: Rising Action`,
      episodeNumber: 2,
      durationLabel: '24m',
      watched: false,
      progressPct: 0,
    },
    {
      id: `${item.id}-s1e3`,
      title: `${item.title} — Episode 3: Finale`,
      episodeNumber: 3,
      durationLabel: '26m',
      watched: false,
      progressPct: 0,
    },
  ];
}

/** Builds a dedicated movie, series, or live broadcast `<sbc-content-details>` payload with breadcrumbs. */
export function buildWorkbenchItemDetails(
  item: WorkbenchSampleItem,
  inWatchlist: boolean,
): ContentDetailsItem {
  const catLabel = CATEGORY_LABELS[item.category] ?? 'Catalog';
  const upperKind = item.kind.toUpperCase();
  const isSeries = upperKind.includes('SERIES') || upperKind.includes('ANIME') || upperKind.includes('OVA');
  const isLive = Boolean(item.isLive) || upperKind.includes('LIVE');

  const base: ContentDetailsItem = {
    id: item.id,
    title: item.title,
    kind: item.kind,
    contentKind: isLive ? 'live' : isSeries ? 'series' : 'movie',
    rating: item.rating,
    year: item.year,
    durationLabel: item.durationLabel,
    synopsis: item.synopsis,
    ...(item.posterUrl !== undefined ? { posterUrl: item.posterUrl } : {}),
    ...(item.backdropUrl !== undefined ? { backdropUrl: item.backdropUrl } : {}),
    inWatchlist,
    breadcrumbs: [
      { label: 'Home', path: '/' },
      { label: catLabel, path: `/library/${item.category}` },
      { label: item.title },
    ],
  };

  if (isSeries) {
    base.seasons = [{ id: 's1', title: 'Season 1' }];
    base.activeSeasonId = 's1';
    base.episodes = buildSeriesEpisodes(item);
  } else if (isLive) {
    base.liveChannelName = item.title;
    base.liveSchedule = [
      { timeLabel: 'NOW', title: `${item.title} — Live Global Feed` },
      { timeLabel: '+30m', title: 'Engineering & Open Media Spotlight' },
      { timeLabel: '+60m', title: 'Continuous 24/7 Broadcast Stream' },
    ];
  }

  return base;
}

/** Builds a titled library collection `<sbc-content-details>` page showing all matching titles. */
export function buildWorkbenchCollectionDetails(
  category: string,
  allItems: ReadonlyArray<WorkbenchSampleItem>,
): ContentDetailsItem {
  const normalized = category.toLowerCase();
  const matches = normalized === 'all' ? allItems : allItems.filter((item) => item.category === normalized);
  const title = CATEGORY_LABELS[normalized] ?? `${category.toUpperCase()} Collection`;
  const lead = matches[0];

  return {
    id: `collection-${normalized}`,
    title,
    contentKind: 'collection',
    synopsis: `Browse all ${matches.length} curated open-source titles in ${title}. Select any title card to open its full details page or start playback immediately.`,
    ...(lead?.posterUrl !== undefined ? { posterUrl: lead.posterUrl } : {}),
    ...(lead?.backdropUrl !== undefined ? { backdropUrl: lead.backdropUrl } : {}),
    genres: [title],
    breadcrumbs: [
      { label: 'Home', path: '/' },
      { label: 'Browse Catalog', path: '/browse' },
      { label: title },
    ],
    collectionItems: matches.map((entry) => ({
      id: entry.id,
      title: entry.title,
      kind: entry.kind,
      year: entry.year,
      rating: entry.rating,
      durationLabel: entry.durationLabel,
      ...(entry.posterUrl !== undefined ? { posterUrl: entry.posterUrl } : {}),
      ...(entry.backdropUrl !== undefined ? { backdropUrl: entry.backdropUrl } : {}),
    })),
  };
}

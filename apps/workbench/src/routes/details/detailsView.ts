import { ensureSharedChildEl, renderSharedDetailsView } from '@openwebclient/app-kit/views';
import type { ContentDetailsItem, ContentFeaturedEpisode, SbcContentDetails } from '@openwebclient/ui-catalog';
import { buildWorkbenchItemDetails, resolveWorkbenchCatalogPool } from '../../features/catalog/index.ts';
import type { WorkbenchSeriesDetailsPayload, WorkbenchViewRenderContext } from '../../shared/index.ts';
import { WORKBENCH_DEFAULTS } from '../../shared/workbenchDefaults.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

const seriesDetailsCache = new Map<string, WorkbenchSeriesDetailsPayload>();
const seriesInFlight = new Set<string>();

const readQueryParam = (route: string, key: string): string | undefined => {
  const qIdx = route.indexOf('?');
  if (qIdx < 0) return undefined;
  const val = new URLSearchParams(route.slice(qIdx + 1)).get(key);
  return val || undefined;
};

const extractDetailsId = (ctx: WorkbenchViewRenderContext): string => {
  if (ctx.params['id']) return ctx.params['id'];
  if (!ctx.route.startsWith(WORKBENCH_DEFAULTS.detailsPathPrefix)) return '';
  const raw = ctx.route.slice(WORKBENCH_DEFAULTS.detailsPathPrefix.length).split('?')[0] ?? '';
  return decodeURIComponent(raw);
};

const pickFeaturedEpisode = (
  details: ContentDetailsItem,
  preferredEpId?: string,
): ContentFeaturedEpisode | null => {
  const eps = details.episodes ?? [];
  if (eps.length === 0) return null;
  if (preferredEpId) {
    const match = eps.find((e) => e.id === preferredEpId);
    if (match) return match;
  }
  return eps.find((e) => (e.progressPct ?? 0) > 0) ?? eps.find((e) => !e.watched) ?? eps[0] ?? null;
};

/** Hydrates `<sbc-content-details>` or a clean "Title not found" state for `/details/:id`. */
export const renderDetailsView = (ctx: WorkbenchViewRenderContext): void => {
  const host = ctx.viewHost;
  if (!host) return;

  const id = extractDetailsId(ctx);
  const nextEpisodeId = readQueryParam(ctx.route, 'nextEpisode');
  const pool = resolveWorkbenchCatalogPool(ctx.activeItems);

  const viewedItem = pool.find((entry) => entry.id === id) ?? null;
  const seriesLookupId = viewedItem?.seriesId || id;
  const preferredEpisodeId = nextEpisodeId ?? (viewedItem?.seriesId ? viewedItem.id : undefined);
  const detailsEl = ensureSharedChildEl<SbcContentDetails>(
    host,
    '#content-details, sbc-content-details',
    SBC_TAGS.CONTENT_DETAILS,
    (el) => { el.id = 'content-details'; },
  );

  const cacheKey = `${ctx.activeBackend?.backendId ?? WORKBENCH_DEFAULTS.storageScope}:${seriesLookupId}`;
  const cached = seriesDetailsCache.get(cacheKey);

  if (cached) {
    const activeSeasonId = ctx.getActiveSeasonId(seriesLookupId) ?? cached.featuredEpisode?.seasonId ?? cached.seasons[0]?.id;
    const base = buildWorkbenchItemDetails(cached.seriesItem, ctx.savedWatchlist.some((e) => e.id === seriesLookupId), activeSeasonId, pool);

    const merged: ContentDetailsItem = {
      ...base,
      contentKind: 'series',
      seasons: cached.seasons,
      episodes: cached.episodes,
      activeSeasonId: activeSeasonId ?? null,
    };

    const featuredEpisode = pickFeaturedEpisode(merged, preferredEpisodeId) ?? cached.featuredEpisode;
    detailsEl.item = { ...merged, featuredEpisode };
    detailsEl.inWatchlist = ctx.savedWatchlist.some((e) => e.id === seriesLookupId);
    return;
  }

  renderSharedDetailsView({
    host,
    detailsEl,
    items: pool,
    routeId: id,
    isInWatchlist: (item) => ctx.savedWatchlist.some((entry) => entry.id === item.id),
    buildItemDetails: (item, isSaved) => {
      const built = buildWorkbenchItemDetails(item, isSaved, ctx.getActiveSeasonId(item.id), pool);
      const featuredEpisode = pickFeaturedEpisode(built, preferredEpisodeId);
      return featuredEpisode ? { ...built, featuredEpisode } : built;
    },
  });

  if (seriesLookupId && ctx.activeBackend?.loadSeriesDetails && !seriesInFlight.has(cacheKey)) {
    seriesInFlight.add(cacheKey);
    void ctx.activeBackend.loadSeriesDetails(seriesLookupId, preferredEpisodeId).then((loaded) => {
      seriesInFlight.delete(cacheKey);
      if (!loaded) return;
      seriesDetailsCache.set(cacheKey, loaded);
      if (extractDetailsId(ctx) === id) renderDetailsView(ctx);
    }).catch(() => {
      seriesInFlight.delete(cacheKey);
    });
  }
};

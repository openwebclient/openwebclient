import type { L0TrickplayDescriptor } from '@openwebclient/backend-contract/l0';

/** Raw Jellyfin Trickplay resolution block nested under `BaseItemDto.Trickplay[mediaSourceId][width]`. */
export interface JellyfinTrickplaySpec {
  readonly Width?: number;
  readonly Height?: number;
  readonly TileWidth?: number;
  readonly TileHeight?: number;
  readonly ThumbnailCount?: number;
  readonly Interval?: number;
  readonly Bandwidth?: number;
}

/** Map of `mediaSourceId -> widthString -> JellyfinTrickplaySpec` returned by Jellyfin 10.9+. */
export type JellyfinTrickplayMap = Readonly<Record<string, Readonly<Record<string, JellyfinTrickplaySpec>>>>;

/** Normalized storyboard thumbnail cue for seek-preview scrubbing. */
export interface JellyfinTrickplayCue {
  readonly index: number;
  readonly startSec: number;
  readonly endSec: number;
  readonly tileIndex: number;
  readonly tileUrl: string;
  readonly width: number;
  readonly height: number;
  readonly tileWidth: number;
  readonly tileHeight: number;
  readonly x: number;
  readonly y: number;
  readonly intervalMs: number;
}

/** Normalized Trickplay resolution summary and storyboard cue collection for an item. */
export interface TrickplayInfoResult {
  readonly itemId: string;
  readonly mediaSourceId: string;
  readonly available: boolean;
  readonly selectedWidth: number;
  readonly width: number;
  readonly height: number;
  readonly tileWidth: number;
  readonly tileHeight: number;
  readonly intervalMs: number;
  readonly thumbnailCount: number;
  readonly availableWidths: number[];
  readonly cues: JellyfinTrickplayCue[];
}

/** Returns an empty `TrickplayInfoResult` when no storyboard metadata exists. */
export const emptyTrickplayInfo = (itemId: string, mediaSourceId: string): TrickplayInfoResult => {
  return {
    itemId, mediaSourceId, available: false, selectedWidth: 0, width: 0, height: 0,
    tileWidth: 0, tileHeight: 0, intervalMs: 0, thumbnailCount: 0, availableWidths: [], cues: [],
  };
};

const isPlainRecord = (v: unknown): v is Record<string, unknown> => {
  return Boolean(v && typeof v === 'object' && !Array.isArray(v));
};

const readNum = (obj: Record<string, unknown>, key: string, fallback = 0): number => {
  const val = Reflect.get(obj, key);
  return typeof val === 'number' && Number.isFinite(val) && val > 0 ? val : fallback;
};

/** Normalizes a Jellyfin `Trickplay` metadata map into deterministic sprite-sheet `JellyfinTrickplayCue[]`. */
export const normalizeTrickplayMetadata = ({
  origin, itemId, mediaSourceId, trickplayMap, preferredWidth, accessToken,
}: {
  origin: string; itemId: string; mediaSourceId?: string;
  trickplayMap: unknown; preferredWidth?: number; accessToken?: string | null;
}): TrickplayInfoResult => {
  const cleanOrigin = String(origin || '').replace(/\/+$/, '');
  const fallbackSourceId = mediaSourceId || itemId;
  if (!isPlainRecord(trickplayMap)) return emptyTrickplayInfo(itemId, fallbackSourceId);

  const sourceKey = (mediaSourceId && isPlainRecord(trickplayMap[mediaSourceId]))
    ? mediaSourceId
    : Object.keys(trickplayMap).find((k) => isPlainRecord(trickplayMap[k]));
  if (!sourceKey) return emptyTrickplayInfo(itemId, fallbackSourceId);

  const widthMap = trickplayMap[sourceKey];
  if (!isPlainRecord(widthMap)) return emptyTrickplayInfo(itemId, sourceKey);

  const availableWidths = Object.keys(widthMap).map(Number).filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b);
  const selectedWidth = (preferredWidth && availableWidths.includes(preferredWidth))
    ? preferredWidth
    : availableWidths[availableWidths.length - 1] ?? 0;

  const specRaw = widthMap[String(selectedWidth)];
  if (!isPlainRecord(specRaw)) return emptyTrickplayInfo(itemId, sourceKey);

  const width = readNum(specRaw, 'Width', selectedWidth);
  const height = readNum(specRaw, 'Height', Math.round((width * 9) / 16));
  const tileWidth = readNum(specRaw, 'TileWidth', 10);

  const tileHeight = readNum(specRaw, 'TileHeight', 10);
  const thumbnailCount = readNum(specRaw, 'ThumbnailCount', 0);
  const intervalMs = readNum(specRaw, 'Interval', 10_000);
  if (thumbnailCount <= 0 || width <= 0 || height <= 0) return emptyTrickplayInfo(itemId, sourceKey);

  const perTile = tileWidth * tileHeight;
  const apiKeyParam = accessToken ? `&api_key=${encodeURIComponent(accessToken)}` : '';
  const cues: JellyfinTrickplayCue[] = [];

  for (let i = 0; i < thumbnailCount; i += 1) {
    const tileIndex = Math.floor(i / perTile);
    const offset = i % perTile;
    cues.push({
      index: i,
      startSec: (i * intervalMs) / 1000,
      endSec: ((i + 1) * intervalMs) / 1000,
      tileIndex,
      tileUrl: `${cleanOrigin}/Videos/${encodeURIComponent(itemId)}/Trickplay/${selectedWidth}/${tileIndex}.jpg?mediaSourceId=${encodeURIComponent(sourceKey)}${apiKeyParam}`,
      width,
      height,
      tileWidth,
      tileHeight,
      x: (offset % tileWidth) * width,
      y: Math.floor(offset / tileWidth) * height,
      intervalMs,
    });
  }

  return { itemId, mediaSourceId: sourceKey, available: cues.length > 0, selectedWidth, width, height, tileWidth, tileHeight, intervalMs, thumbnailCount, availableWidths, cues };
};

/** Projects a `TrickplayInfoResult` into an L0 `L0TrickplayDescriptor` for `PlaybackSourceDescriptor`. */
export const toL0TrickplayDescriptor = (info: TrickplayInfoResult): L0TrickplayDescriptor | null => {
  if (!info.available || info.cues.length === 0) return null;
  return {
    width: info.width,
    height: info.height,
    intervalMs: info.intervalMs,
    spriteUrls: Array.from(new Set(info.cues.map((c) => c.tileUrl))),
    tileWidth: info.tileWidth,
    tileHeight: info.tileHeight,
  };
};

import type {
  MediaSegmentRecord,
  RawMediaSegmentDto,
  SegmentSkipEvaluation,
  SegmentSkipPolicy,
  TrickplayManifest,
  TrickplayTileFrame,
} from './types/index.ts';

const SEG_TYPES: readonly MediaSegmentRecord['type'][] = ['Intro', 'Outro', 'Recap', 'Commercial', 'Preview'];

/** Resolves the tiled JPEG sprite sheet URL and CSS coordinates for a scrub timestamp. */
export const resolveTrickplayTile = (m: TrickplayManifest, timeSec: number): TrickplayTileFrame => {
  const intervalMs = Math.max(100, m.intervalMs);
  const perSheet = Math.max(1, m.tileWidth * m.tileHeight);
  const clampedRaw = Math.max(0, Number.isFinite(timeSec) ? timeSec : 0);
  const idx = Math.min(Math.max(0, m.thumbnailCount - 1), Math.max(0, Math.floor((clampedRaw * 1000) / intervalMs)));

  const sheetIndex = Math.floor(idx / perSheet);
  const tileIndex = idx % perSheet;
  const offsetX = (tileIndex % m.tileWidth) * m.width;
  const offsetY = Math.floor(tileIndex / m.tileWidth) * m.height;
  const q = m.mediaSourceId ? `?mediaSourceId=${encodeURIComponent(m.mediaSourceId)}` : '';

  return {
    spriteUrl: `${m.serverUrl.replace(/\/+$/, '')}/Videos/${encodeURIComponent(m.itemId)}/Trickplay/${m.width}/${sheetIndex}.jpg${q}`,
    sheetIndex,
    tileIndex,
    offsetX,
    offsetY,
    width: m.width,
    height: m.height,
    backgroundPosition: `-${offsetX}px -${offsetY}px`,
    backgroundSize: `${m.tileWidth * m.width}px ${m.tileHeight * m.height}px`,
    clampedTimeSec: (idx * intervalMs) / 1000,
  };
};

/** Normalizes raw `/MediaSegments/{itemId}` tick entries into sorted second-based segments. */
export const normalizeMediaSegments = (items: readonly RawMediaSegmentDto[]): readonly MediaSegmentRecord[] => {
  const out: MediaSegmentRecord[] = [];
  for (let i = 0; i < items.length; i += 1) {
    const raw = items[i];
    if (!raw) continue;

    const startSec = Math.max(0, Number(raw.StartTicks ?? 0) / 1e7);
    const endSec = Math.max(0, Number(raw.EndTicks ?? 0) / 1e7);
    if (endSec <= startSec) continue;

    const segType = SEG_TYPES.find((t) => t === raw.Type) ?? 'Unknown';
    out.push({ id: String(raw.Id || `seg-${i}`), type: segType, startSec, endSec });
  }
  return out.sort((a, b) => a.startSec - b.startSec);
};

/** Evaluates active MediaSegment and returns a one-shot auto-skip verdict without trapping manual rewinds. */
export const evaluateMediaSegmentSkip = (
  segments: readonly MediaSegmentRecord[],
  positionSec: number,
  policy: SegmentSkipPolicy = {},
  skipped: ReadonlySet<string> = new Set(),
): SegmentSkipEvaluation => {
  const active = segments.find((s) => positionSec >= s.startSec && positionSec < s.endSec) ?? null;
  if (!active) return { activeSegment: null, shouldAutoSkip: false, targetSeekSec: null, buttonLabel: null };

  const auto = (active.type === 'Intro' || active.type === 'Outro' || active.type === 'Recap') && policy[`autoSkip${active.type}`];
  return {
    activeSegment: active,
    shouldAutoSkip: Boolean(auto) && !skipped.has(active.id),
    targetSeekSec: active.endSec,
    buttonLabel: `Skip ${active.type}`,
  };
};

import type { SkipSegment } from '@openwebclient/data-types/media';
import { isRecord } from '@openwebclient/primitives/guards';
import { SKIP_SEGMENT_KIND, type SkipSegmentKind } from '../playerEnums.ts';
import { PLAYER_THRESHOLDS } from '../playerProtocol.ts';

export {
  SKIP_SEGMENT_KIND,
  SKIP_SEGMENT_KINDS,
  isSkipSegmentKind,
  type SkipSegmentKind,
} from '../playerEnums.ts';

const isFiniteNumber = (value: unknown): value is number => {
  return typeof value === 'number' && Number.isFinite(value);
};

const normalizeLabel = (value: unknown): string => {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return trimmed.length > PLAYER_THRESHOLDS.LABEL_MAX_LEN
    ? trimmed.slice(0, PLAYER_THRESHOLDS.LABEL_MAX_LEN).trim()
    : trimmed;
};

const compareSegments = (a: SkipSegment, b: SkipSegment): number => {
  return a.startSec - b.startSec || b.endSec - a.endSec || a.label.localeCompare(b.label);
};

/**
 * Filters malformed runtime entries and returns sorted, finite, positive-length segments.
 * Zero-length, negative, reversed, and non-finite ranges are dropped. Overlapping segments stay
 * intact and resolve deterministically by earliest start, then longest span.
 */
const normalizeSkipSegmentEntry = (entry: unknown): SkipSegment | null => {
  if (!isRecord(entry)) return null;
  const startSec = entry['startSec'];
  const endSec = entry['endSec'];
  if (!isFiniteNumber(startSec) || !isFiniteNumber(endSec)) return null;
  if (startSec < 0 || endSec <= startSec) return null;

  const label = normalizeLabel(entry['label']) || 'Segment';
  return { label, startSec, endSec };
};

export const normalizeSkipSegments = (raw: unknown): SkipSegment[] => {
  if (!Array.isArray(raw)) return [];
  const normalized: SkipSegment[] = [];
  for (const entry of raw) {
    const segment = normalizeSkipSegmentEntry(entry);
    if (segment) normalized.push(segment);
  }
  normalized.sort(compareSegments);
  return normalized;
};

/** Classifies intro, recap, outro/credits, and generic skip labels for prompts and handoff. */
export const classifySkipSegment = (segment: SkipSegment): SkipSegmentKind => {
  const text = String(segment.label || '').toLowerCase();
  if (text.includes('recap') || text.includes('previously')) return SKIP_SEGMENT_KIND.RECAP;
  if (text.includes('intro') || text.includes('opening')) return SKIP_SEGMENT_KIND.INTRO;

  if (text.includes('outro') || text.includes('credits') || text.includes('ending')) return SKIP_SEGMENT_KIND.OUTRO;
  return SKIP_SEGMENT_KIND.SEGMENT;
};

/** Returns a stable one-shot key for deduplicating automatic skips per item. */
export const skipSegmentKey = (segment: SkipSegment): string => {
  return `${segment.label}:${segment.startSec}:${segment.endSec}`;
};

/** Builds a human-readable button/live-status prompt without duplicating an existing `Skip` prefix. */
export const formatSkipPrompt = (segment: SkipSegment | null | undefined): string => {
  if (!segment) return '';
  const label = normalizeLabel(segment.label);
  if (!label) return 'Skip Segment';
  if (/^skip\b/i.test(label)) return label;
  return `Skip ${label}`;
};

/** Extracts the noun shown after `Skip` or `Skipped` (e.g. `Intro`, `Recap`, `Outro`). */
export const formatSkipNoun = (segment: SkipSegment | null | undefined): string => {
  if (!segment) return 'segment';
  const noun = normalizeLabel(segment.label).replace(/^skip\s+/i, '').trim();
  return noun || 'segment';
};

/** Resolves the single active segment at `positionSec`, using deterministic sorted precedence. */
export const findActiveSkipSegment = (
  segments: ReadonlyArray<SkipSegment>,
  positionSec: number,
): SkipSegment | null => {
  if (!isFiniteNumber(positionSec) || positionSec < 0) return null;
  for (const segment of normalizeSkipSegments(segments)) {
    if (positionSec >= segment.startSec && positionSec < segment.endSec) return segment;
  }
  return null;
};

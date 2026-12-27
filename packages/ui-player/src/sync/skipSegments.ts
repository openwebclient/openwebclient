import type { SkipSegment } from '@openwebclient/backend-contract/types';

/** Semantic classification inferred from a {@link SkipSegment} label. */
export type SkipSegmentKind = 'intro' | 'recap' | 'outro' | 'segment';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function normalizeLabel(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return trimmed.length > 64 ? trimmed.slice(0, 64).trim() : trimmed;
}

function compareSegments(a: SkipSegment, b: SkipSegment): number {
  return a.startSec - b.startSec || b.endSec - a.endSec || a.label.localeCompare(b.label);
}

/**
 * Filters malformed runtime entries and returns sorted, finite, positive-length segments.
 * Zero-length, negative, reversed, and non-finite ranges are dropped. Overlapping segments stay
 * intact and resolve deterministically by earliest start, then longest span.
 */
function normalizeSkipSegmentEntry(entry: unknown): SkipSegment | null {
  if (!isRecord(entry)) return null;
  const startSec = entry['startSec'];
  const endSec = entry['endSec'];
  if (!isFiniteNumber(startSec) || !isFiniteNumber(endSec)) return null;
  if (startSec < 0 || endSec <= startSec) return null;

  const label = normalizeLabel(entry['label']) || 'Segment';
  return { label, startSec, endSec };
}

export function normalizeSkipSegments(raw: unknown): SkipSegment[] {
  if (!Array.isArray(raw)) return [];
  const normalized: SkipSegment[] = [];
  for (const entry of raw) {
    const segment = normalizeSkipSegmentEntry(entry);
    if (segment) normalized.push(segment);
  }
  normalized.sort(compareSegments);
  return normalized;
}

/** Classifies intro, recap, outro/credits, and generic skip labels for prompts and handoff. */
export function classifySkipSegment(segment: SkipSegment): SkipSegmentKind {
  const text = String(segment.label || '').toLowerCase();
  if (text.includes('recap') || text.includes('previously')) return 'recap';
  if (text.includes('intro') || text.includes('opening')) return 'intro';

  if (text.includes('outro') || text.includes('credits') || text.includes('ending')) return 'outro';
  return 'segment';
}

/** Returns a stable one-shot key for deduplicating automatic skips per item. */
export function skipSegmentKey(segment: SkipSegment): string {
  return `${segment.label}:${segment.startSec}:${segment.endSec}`;
}

/** Builds a human-readable button/live-status prompt without duplicating an existing `Skip` prefix. */
export function formatSkipPrompt(segment: SkipSegment | null | undefined): string {
  if (!segment) return '';
  const label = normalizeLabel(segment.label);
  if (!label) return 'Skip Segment';
  if (/^skip\b/i.test(label)) return label;
  return `Skip ${label}`;
}

/** Extracts the noun shown after `Skip` or `Skipped` (e.g. `Intro`, `Recap`, `Outro`). */
export function formatSkipNoun(segment: SkipSegment | null | undefined): string {
  if (!segment) return 'segment';
  const noun = normalizeLabel(segment.label).replace(/^skip\s+/i, '').trim();
  return noun || 'segment';
}

/** Resolves the single active segment at `positionSec`, using deterministic sorted precedence. */
export function findActiveSkipSegment(
  segments: ReadonlyArray<SkipSegment>,
  positionSec: number,
): SkipSegment | null {
  if (!isFiniteNumber(positionSec) || positionSec < 0) return null;
  for (const segment of normalizeSkipSegments(segments)) {
    if (positionSec >= segment.startSec && positionSec < segment.endSec) return segment;
  }
  return null;
}

import type { SubtitleCue } from '@openwebclient/data-types/player';

/** Subtitle track descriptor shape accepted by `selectPreferredSubtitleTrack`. */
export interface SubtitleTrackPolicyCandidate {
  readonly id?: string;
  readonly language?: string;
  readonly label?: string;
  readonly forced?: boolean;
  readonly default?: boolean;
  readonly requiresServerBurnIn?: boolean;
}

/** Policy options for selecting a subtitle track. */
export interface SubtitleTrackPolicy {
  readonly preferredLanguages?: ReadonlyArray<string>;
  readonly mode?: 'off' | 'auto' | 'forced-only';
  readonly allowServerBurnIn?: boolean;
}

/** Audio track descriptor shape accepted by `selectPreferredAudioTrack`. */
export interface AudioTrackPolicyCandidate {
  readonly id?: string;
  readonly language?: string;
  readonly label?: string;
  readonly default?: boolean;
}

/** Policy options for selecting an audio track. */
export interface AudioTrackPolicy {
  readonly preferredLanguages?: ReadonlyArray<string>;
}

import { stripHtmlTags } from './textSanitizers.ts';

const RTL_CHAR_RE = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const BIDI_ISOLATE_RE = /^[\u2067\u202B].*[\u2069\u202C]$/;

const sanitizeText = (raw: string): string =>
  stripHtmlTags(
    String(raw || '')
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/\{\\[^}]*\}/g, '')
      .replace(/\\N/g, '\n')
      .replace(/\\n/g, '\n'),
  ).trim();

const preserveRtlBidi = (text: string): string =>
  text
    .split('\n')
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed || !RTL_CHAR_RE.test(trimmed) || BIDI_ISOLATE_RE.test(trimmed)) return trimmed;
      return `\u2067${trimmed}\u2069`;
    })
    .filter(Boolean)
    .join('\n');

const normalizeLang = (lang: string | undefined): string => (lang ?? '').trim().toLowerCase();

const matchesLang = (trackLang: string | undefined, prefLang: string): boolean => {
  const t = normalizeLang(trackLang);
  const p = normalizeLang(prefLang);
  if (!t || !p) return false;
  if (t === p) return true;
  return t.split('-')[0] === p.split('-')[0];
};

/** Shifts subtitle cues by `offsetMs`, clamping `startSec >= 0` and preserving chronological order. */
export const applySubtitleOffset = (
  cues: ReadonlyArray<SubtitleCue>,
  offsetMs: number,
): SubtitleCue[] => {
  const offsetSec = Number.isFinite(offsetMs) ? offsetMs / 1000 : 0;
  const shifted: SubtitleCue[] = [];
  for (const cue of cues) {
    const startSec = Math.max(0, Number((cue.startSec + offsetSec).toFixed(3)));
    const endSec = Math.max(0, Number((cue.endSec + offsetSec).toFixed(3)));
    if (endSec <= startSec) continue;
    shifted.push({ id: cue.id, startSec, endSec, text: cue.text });
  }
  return shifted.sort((a, b) => a.startSec - b.startSec || a.endSec - b.endSec || a.id.localeCompare(b.id));
};

/** Normalizes cue ordering, sanitizes unsafe HTML/CSS/ASS tags, deduplicates exact duplicates, and isolates RTL lines. */
export const normalizeSubtitleCues = (cues: ReadonlyArray<SubtitleCue>): SubtitleCue[] => {
  const seen = new Set<string>();
  const out: SubtitleCue[] = [];

  for (const cue of cues) {
    if (!Number.isFinite(cue.startSec) || !Number.isFinite(cue.endSec) || cue.endSec <= cue.startSec) continue;

    const text = preserveRtlBidi(sanitizeText(cue.text));
    if (!text) continue;

    const key = `${cue.startSec}:${cue.endSec}:${text}`;
    if (seen.has(key)) continue;

    seen.add(key);
    out.push({ id: cue.id, startSec: cue.startSec, endSec: cue.endSec, text });
  }

  return out.sort((a, b) => a.startSec - b.startSec || a.endSec - b.endSec || a.id.localeCompare(b.id));
};

/** Selects the best subtitle track respecting off/forced/default/preferred-language and non-bitmap preference. */
export const selectPreferredSubtitleTrack = <T extends SubtitleTrackPolicyCandidate>(
  tracks: ReadonlyArray<T>,
  policy: SubtitleTrackPolicy = {},
): T | null => {
  if (policy.mode === 'off' || tracks.length === 0) return null;
  const allowBurnIn = policy.allowServerBurnIn === true;
  const eligible = allowBurnIn ? [...tracks] : tracks.filter((t) => !t.requiresServerBurnIn);
  if (eligible.length === 0) return null;

  const ranked = [...eligible].sort((a, b) => Number(Boolean(a.requiresServerBurnIn)) - Number(Boolean(b.requiresServerBurnIn)));
  const pool = policy.mode === 'forced-only' ? ranked.filter((t) => Boolean(t.forced)) : ranked;
  if (pool.length === 0) return null;

  for (const pref of policy.preferredLanguages ?? []) {
    const langMatches = pool.filter((t) => matchesLang(t.language, pref));
    const exactDefault = langMatches.find((t) => t.default && !t.forced);
    if (exactDefault) return exactDefault;
    const nonForced = langMatches.find((t) => !t.forced);
    if (nonForced) return nonForced;
    if (langMatches[0]) return langMatches[0];
  }

  return pool.find((t) => Boolean(t.default)) ?? pool.find((t) => Boolean(t.forced)) ?? null;
};

/** Selects the preferred audio track by language priority, falling back to default or first track. */
export const selectPreferredAudioTrack = <T extends AudioTrackPolicyCandidate>(
  tracks: ReadonlyArray<T>,
  policy: AudioTrackPolicy = {},
): T | null => {
  if (tracks.length === 0) return null;
  for (const pref of policy.preferredLanguages ?? []) {
    const matches = tracks.filter((t) => matchesLang(t.language, pref));
    const defMatch = matches.find((t) => Boolean(t.default));
    if (defMatch) return defMatch;
    if (matches[0]) return matches[0];
  }
  return tracks.find((t) => Boolean(t.default)) ?? tracks[0] ?? null;
};

import { isImageSubtitleCodec } from '@openwebclient/data-types';
import {
  TRACK_SWITCH_MODE,
  type PlaybackAudioTrackDescriptor,
  type PlaybackSubtitleTrackDescriptor,
} from '@openwebclient/data-types/backend';
import type { PlayerSidecarSubtitleRoute } from './types/index.ts';

const isAssOrSsaSubtitle = (descriptor: PlaybackSubtitleTrackDescriptor): boolean => {
  const format = String(descriptor.format ?? '').trim().toLowerCase();
  const codec = String(descriptor.codec ?? '').trim().toLowerCase();
  if (format === 'ass' || format === 'ssa' || codec === 'ass' || codec === 'ssa') return true;
  const candidateUrl = descriptor.url ?? descriptor.fallbackUrls?.[0] ?? '';
  const pathOnly = candidateUrl.split('?')[0]?.toLowerCase() ?? '';
  return pathOnly.endsWith('.ass') || pathOnly.endsWith('.ssa');
};

/** Normalizes mixed subtitle descriptors and string labels into authoritative descriptors. */
export const normalizeSubtitleEntries = (
  entries: ReadonlyArray<PlaybackSubtitleTrackDescriptor | string> | undefined,
): PlaybackSubtitleTrackDescriptor[] => {
  if (!entries?.length) return [];
  const seen = new Set<string>();
  const out: PlaybackSubtitleTrackDescriptor[] = [];

  for (const entry of entries) {
    if (typeof entry === 'string') {
      const label = entry.trim();
      if (!label || label === 'off' || seen.has(label)) continue;
      seen.add(label);
      out.push({ id: label, language: '', label, switchMode: TRACK_SWITCH_MODE.IN_BAND });
      continue;
    }

    if (!entry.label || entry.label === 'off' || seen.has(entry.label)) continue;
    seen.add(entry.label);
    const burnIn = Boolean(entry.requiresServerBurnIn || entry.burnedIn || isImageSubtitleCodec(entry.codec));
    const hasSidecarUrl = Boolean(entry.url || entry.fallbackUrls?.length);
    const switchMode = entry.switchMode
      ?? (burnIn ? TRACK_SWITCH_MODE.SERVER_RENEGOTIATE : hasSidecarUrl ? TRACK_SWITCH_MODE.SIDECAR : TRACK_SWITCH_MODE.IN_BAND);
    out.push({ ...entry, ...(burnIn ? { requiresServerBurnIn: true, burnedIn: true } : {}), switchMode });
  }

  return out;
};

/** Normalizes mixed audio descriptors and string labels into authoritative descriptors. */
export const normalizeAudioEntries = (
  entries: ReadonlyArray<PlaybackAudioTrackDescriptor | string> | undefined,
): PlaybackAudioTrackDescriptor[] => {
  if (!entries?.length) return [];
  const seen = new Set<string>();
  const out: PlaybackAudioTrackDescriptor[] = [];

  for (const entry of entries) {
    if (typeof entry === 'string') {
      const label = entry.trim();
      if (!label || seen.has(label)) continue;
      seen.add(label);
      out.push({ id: label, language: '', label, switchMode: TRACK_SWITCH_MODE.IN_BAND });
      continue;
    }
    if (!entry.label || seen.has(entry.label)) continue;
    seen.add(entry.label);
    out.push(entry);
  }

  return out;
};

/** Routes a subtitle descriptor (or null for clearing) into `.ass`/`.ssa` vs `.vtt` sidecar fields. */
export const toSidecarRoute = (descriptor: PlaybackSubtitleTrackDescriptor | null): PlayerSidecarSubtitleRoute => {
  if (!descriptor) {
    return { assSubtitleUrl: null, subtitlesUrl: null, subtitleFallbackUrls: [], descriptor: null };
  }
  const primaryUrl = descriptor.url ?? descriptor.fallbackUrls?.[0] ?? null;
  const fallbackUrls = descriptor.fallbackUrls ?? (primaryUrl ? [primaryUrl] : []);
  if (isAssOrSsaSubtitle(descriptor)) {
    return { assSubtitleUrl: primaryUrl, subtitlesUrl: null, subtitleFallbackUrls: fallbackUrls, descriptor };
  }
  return { assSubtitleUrl: null, subtitlesUrl: primaryUrl, subtitleFallbackUrls: fallbackUrls, descriptor };
};

/** Parses an opaque L0 track ID into a numeric stream index (`-1` for `null` / off). */
export const parseStreamIndex = (trackId: string | null | undefined): number | undefined => {
  if (trackId === null) return -1;
  if (trackId === undefined || trackId === '') return undefined;
  const parsed = Number(trackId);
  return Number.isInteger(parsed) ? parsed : undefined;
};

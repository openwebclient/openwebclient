import type { SubtitleCue, SubtitleStyleOptions } from '@openwebclient/data-types/player';
import { stripHtmlTags } from './textSanitizers.ts';

/** Canonical subtitle format identifiers. */
export const SUBTITLE_FORMAT = { VTT: 'vtt', SRT: 'srt', ASS: 'ass', SSA: 'ssa' } as const;
const ASS_DEFAULT_FIELDS = ['Layer', 'Start', 'End', 'Style', 'Name', 'MarginL', 'MarginR', 'MarginV', 'Effect', 'Text'] as const;

const FONT_SIZE_CSS: Readonly<Record<string, string>> = {
  small: '0.85rem',
  medium: '1.05rem',
  large: '1.35rem',
};

const EDGE_STYLE_CSS: Readonly<Record<string, string>> = {
  none: 'none',
  'drop-shadow': '1px 1px 2px #000, 0 0 4px #000',
  outline: '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000',
};

const normalizeSubtitleText = (raw: string): string =>
  String(raw || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');

const parseTimestampSec = (raw: string | undefined): number => {
  const parts = String(raw || '').trim().replace(',', '.').split(':').map(Number);
  if (parts.length < 2 || parts.length > 3 || parts.some(Number.isNaN)) return NaN;
  return parts.reduce((acc, n) => acc * 60 + n, 0);
};

const sanitizeCueText = (raw: string | undefined): string =>
  stripHtmlTags(String(raw || '').replace(/\{\\[^}]*\}/g, '').replace(/\\N/gi, '\n')).trim();

const pushValidCue = (cues: SubtitleCue[], id: string, startSec: number, endSec: number, text: string): void => {
  if (!Number.isNaN(startSec) && !Number.isNaN(endSec) && endSec > startSec && text) {
    cues.push({ id, startSec, endSec, text });
  }
};

const parseVttOrSrt = (text: string): SubtitleCue[] => {
  const cues: SubtitleCue[] = [];
  for (const block of normalizeSubtitleText(text).split(/\n{2,}/)) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const firstLine = lines[0];
    if (!firstLine || firstLine.startsWith('WEBVTT') || firstLine.startsWith('NOTE')) continue;

    const timeLineIdx = lines.findIndex((l) => l.includes('-->'));
    const timeLine = timeLineIdx >= 0 ? lines[timeLineIdx] : undefined;
    const [rawStart, rawEndWithSettings] = timeLine ? timeLine.split('-->') : [];
    if (!rawStart || !rawEndWithSettings) continue;

    const startSec = parseTimestampSec(rawStart);
    const endSec = parseTimestampSec(rawEndWithSettings.trim().split(/\s+/)[0]);
    const cueText = sanitizeCueText(lines.slice(timeLineIdx + 1).join('\n'));
    pushValidCue(cues, timeLineIdx > 0 ? firstLine : `cue-${cues.length + 1}`, startSec, endSec, cueText);
  }
  return cues.sort((a, b) => a.startSec - b.startSec);
};

const parseAss = (text: string): SubtitleCue[] => {
  const cues: SubtitleCue[] = [];
  let inEvents = false;
  let fields: ReadonlyArray<string> = ASS_DEFAULT_FIELDS;

  for (const rawLine of normalizeSubtitleText(text).split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('[')) {
      inEvents = line.toLowerCase() === '[events]';
      continue;
    }
    if (!inEvents) continue;

    if (line.startsWith('Format:')) {
      fields = line.slice('Format:'.length).split(',').map((f) => f.trim());
      continue;
    }
    if (!line.startsWith('Dialogue:')) continue;

    const parts: string[] = [];
    let remaining = line.slice('Dialogue:'.length).trim();
    for (let i = 0; i < fields.length - 1; i += 1) {
      const comma = remaining.indexOf(',');
      if (comma === -1) break;
      parts.push(remaining.slice(0, comma).trim());
      remaining = remaining.slice(comma + 1);
    }
    parts.push(remaining.trim());

    const startSec = parseTimestampSec(parts[fields.indexOf('Start')]);
    const endSec = parseTimestampSec(parts[fields.indexOf('End')]);
    const cueText = sanitizeCueText(parts[fields.indexOf('Text')]);
    pushValidCue(cues, `ass-${cues.length + 1}`, startSec, endSec, cueText);
  }
  return cues.sort((a, b) => a.startSec - b.startSec);
};

const SUBTITLE_PARSERS: Readonly<Record<string, (rawText: string) => SubtitleCue[]>> = {
  [SUBTITLE_FORMAT.ASS]: parseAss,
  [SUBTITLE_FORMAT.SSA]: parseAss,
  [SUBTITLE_FORMAT.VTT]: parseVttOrSrt,
  [SUBTITLE_FORMAT.SRT]: parseVttOrSrt,
};

export const detectSubtitleFormat = (rawText: string): 'vtt' | 'srt' | 'ass' => {
  const text = normalizeSubtitleText(rawText).trimStart();
  if (text.startsWith('WEBVTT')) return SUBTITLE_FORMAT.VTT;
  if (/\[Script Info\]|\[Events\]/i.test(text)) return SUBTITLE_FORMAT.ASS;
  if (/\d{2}:\d{2}:\d{2},\d{3}\s*-->/.test(text)) return SUBTITLE_FORMAT.SRT;
  return SUBTITLE_FORMAT.VTT;
};

export const parseSubtitles = (rawText: string, format: string | null = null): SubtitleCue[] =>
  (SUBTITLE_PARSERS[format || detectSubtitleFormat(rawText)] ?? parseVttOrSrt)(rawText);

export const getActiveCues = (cues: ReadonlyArray<SubtitleCue> = [], positionSec = 0): SubtitleCue[] => {
  const pos = Number(positionSec || 0);
  return cues.filter((cue) => pos >= cue.startSec && pos < cue.endSec);
};

export const formatSubtitleStyleCss = (style: SubtitleStyleOptions = {}) => {
  const bgOpacity = Math.max(0, Math.min(1, Number(style.backgroundOpacity ?? 0.75)));
  return {
    fontSize: FONT_SIZE_CSS[style.fontSize ?? 'medium'] ?? FONT_SIZE_CSS['medium'] ?? '1.05rem',
    backgroundColor: `rgba(0, 0, 0, ${bgOpacity})`,
    textShadow: EDGE_STYLE_CSS[style.edgeStyle ?? 'none'] ?? 'none',
    color: style.color || '#ffffff',
  };
};

export {
  applySubtitleOffset,
  normalizeSubtitleCues,
  selectPreferredAudioTrack,
  selectPreferredSubtitleTrack,
  type AudioTrackPolicy,
  type AudioTrackPolicyCandidate,
  type SubtitleTrackPolicy,
  type SubtitleTrackPolicyCandidate,
} from './subtitlePolicy.ts';

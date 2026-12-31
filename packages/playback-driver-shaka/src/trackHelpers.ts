import { PLAYER_EVENT } from '@openwebclient/data-types/player';
import type { EventBus } from '@openwebclient/data-types/runtime';
import type { ShakaPlayerInstanceLike } from './buildShakaConfig.ts';

/** Extracts unique normalized audio language tags from a Shaka Player instance. */
export const readShakaAudioLanguages = (player: ShakaPlayerInstanceLike): string[] => {
  if (typeof player.getAudioTracks === 'function') {
    const langs = player
      .getAudioTracks()
      .map((t) => String((t.language && t.language !== 'und' ? t.language : t.label) || '').trim())
      .filter(Boolean);
    if (langs.length > 0) return Array.from(new Set(langs));
  }
  return typeof player.getAudioLanguages === 'function' ? player.getAudioLanguages() : [];
};

/** Selects the best matching audio language track on a Shaka Player instance. */
export const selectShakaAudioLanguage = (player: ShakaPlayerInstanceLike, lang: string): void => {
  if (typeof player.getAudioTracks === 'function' && typeof player.selectAudioTrack === 'function') {
    const tracks = player.getAudioTracks();
    const norm = lang.toLowerCase();
    const base = norm.split('-')[0] || norm;
    const hit =
      tracks.find((t) => String(t.language || '').toLowerCase() === norm || String(t.label || '').toLowerCase() === norm) ??
      tracks.find((t) => String(t.language || '').toLowerCase().split('-')[0] === base) ??
      tracks[0];
    if (hit) {
      player.selectAudioTrack(hit);
      return;
    }
  }
  player.selectAudioLanguage?.(lang);
};

/** Selects or hides a Shaka text/subtitle track by language, ID, or label. */
export const selectShakaTextTrack = (player: ShakaPlayerInstanceLike, lang: string): void => {
  if (!lang || lang === 'off') {
    player.selectTextTrack?.(null);
    player.setTextTrackVisibility?.(false);
    return;
  }

  player.setTextTrackVisibility?.(true);
  const tracks = player.getTextTracks?.() ?? [];
  const norm = lang.toLowerCase();
  const base = norm.split('-')[0] || norm;

  const hit =
    tracks.find((t) => [t.language, t.originalTextId, t.label].some((v) => String(v || '').toLowerCase() === norm)) ??
    tracks.find((t) => String(t.language || '').toLowerCase().split('-')[0] === base) ??
    tracks[0];

  if (hit) player.selectTextTrack?.(hit);
  player.selectTextLanguage?.(hit?.language || lang);
};

/** Normalizes a Shaka error event into EventBus error/quota/decode signals. */
export const emitShakaErrorEvent = (eventBus: EventBus | null, ev: unknown): void => {
  if (!eventBus) return;
  const rawDetail = ev && typeof ev === 'object' && 'detail' in ev ? Reflect.get(ev, 'detail') : ev;
  const detail = rawDetail && typeof rawDetail === 'object' ? rawDetail : null;
  const rawCode = detail ? Reflect.get(detail, 'code') : undefined;
  const rawCategory = detail ? Reflect.get(detail, 'category') : undefined;
  const rawMessage = detail ? Reflect.get(detail, 'message') : undefined;

  const payload = {
    code: rawCode ?? 'SHAKA_ERR',
    category: rawCategory ?? 'playback',
    message: String(rawMessage || `Shaka error ${String(rawCode ?? '')}`).trim(),
  };

  eventBus.emit(PLAYER_EVENT.SHAKA_ERROR, payload);
  eventBus.emit('playback:error', payload);

  const codeNum = Number(payload.code);
  if (codeNum === 3016 || /QuotaExceededError/i.test(payload.message)) {
    eventBus.emit('playback:quota-exceeded', payload);
  } else if (codeNum === 3015 || /MEDIA_ERR_DECODE/i.test(payload.message)) {
    eventBus.emit('playback:decode-error', payload);
  }
};

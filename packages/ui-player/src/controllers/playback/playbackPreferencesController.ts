import { PLAYER_COMMAND } from '@openwebclient/data-types/player';
import { emitComponentEvent } from '@openwebclient/ui-kit/dom-utils';
import type { VideoPlayerHostLike } from '../../constants.ts';
import { PLAYER_QUALITY_CEILING } from '../../playerEnums.ts';
import { PLAYER_DOM_EVENT } from '../../playerProtocol.ts';
import {
  formatPlaybackSpeed,
  isPlayerQualityCeiling,
  normalizePlaybackSpeed,
  qualityCeilingHeight,
  toPlaybackSpeedInput,
} from '../../sync/playback/playbackControls.ts';
import {
  getPlayerPreferences,
  subscribePlayerPreferences,
  updatePlayerPreferences,
  type PlayerPreferences,
  type PlayerQualityCeiling,
} from '../../sync/playerPreferences.ts';

interface AppliedPreferences {
  speed: number;
  ceiling: PlayerQualityCeiling;
}

const suppressedHosts = new WeakSet<object>();
const syncedPreferences = new WeakMap<object, AppliedPreferences>();

const markSynced = (host: VideoPlayerHostLike, prefs: PlayerPreferences): void => {
  syncedPreferences.set(host, { speed: prefs.playbackSpeed, ceiling: prefs.qualityCeiling });
};

const qualityStatus = (ceiling: PlayerQualityCeiling): string => {
  return ceiling === PLAYER_QUALITY_CEILING.AUTO ? 'Quality: Auto' : `Quality: Up to ${ceiling}`;
};

const applySpeed = (
  host: VideoPlayerHostLike,
  speed: number,
  options: { emit?: boolean; announce?: boolean } = {},
): number => {
  const applied = normalizePlaybackSpeed(speed, 1);
  if (host._els?.video) host._els.video.playbackRate = applied;
  if (host._driver && typeof host._driver.setRate === 'function') host._driver.setRate(applied);
  host._state = { ...host._state, playbackRate: applied };

  if (options.announce) host._playbackStatusText = `Speed ${formatPlaybackSpeed(applied)}`;
  host.updateStatusAndButtons();
  if (options.emit) emitComponentEvent(host, PLAYER_DOM_EVENT.ACTION, { command: PLAYER_COMMAND.SET_RATE, rate: applied });
  return applied;
};

const applyQuality = (
  host: VideoPlayerHostLike,
  ceiling: PlayerQualityCeiling,
  options: { emit?: boolean; announce?: boolean } = {},
): void => {
  const adapter = host._driver?.getActiveAdapter?.() ?? null;
  let appliedToEngine = false;
  if (adapter && typeof adapter.setQualityCeiling === 'function') {
    try {
      appliedToEngine = adapter.setQualityCeiling(qualityCeilingHeight(ceiling)) !== false;
    } catch {
      /* rfc-allow RFC-001-NO-EMPTY-CATCH: failed engine reconfiguration degrades to saved preference feedback */
      appliedToEngine = false;
    }
  }

  if (options.announce) {
    host._playbackStatusText = appliedToEngine
      ? qualityStatus(ceiling)
      : `Quality preference saved (${ceiling === PLAYER_QUALITY_CEILING.AUTO ? 'Auto' : ceiling}); this stream keeps its current quality.`;
  }

  host.updateStatusAndButtons();
  if (options.emit) emitComponentEvent(host, PLAYER_DOM_EVENT.ACTION, { command: PLAYER_COMMAND.SET_QUALITY, qualityCeiling: ceiling });
};

/** Applies and persists a playback rate, sanitizing invalid/out-of-range input through the store. */
export const setPlayerPlaybackSpeed = (host: VideoPlayerHostLike, rawRate: unknown): number => {
  suppressedHosts.add(host);
  let prefs: PlayerPreferences;
  try {
    prefs = updatePlayerPreferences({ playbackSpeed: toPlaybackSpeedInput(rawRate) });
  } finally {
    suppressedHosts.delete(host);
  }

  const applied = applySpeed(host, prefs.playbackSpeed, { emit: true, announce: true });
  markSynced(host, prefs);
  return applied;
};

/** Applies and persists an adaptive quality ceiling (Auto or a height cap) without reloading media. */
export const setPlayerQualityCeiling = (host: VideoPlayerHostLike, rawCeiling: unknown): PlayerQualityCeiling => {
  const candidate: PlayerQualityCeiling = isPlayerQualityCeiling(rawCeiling) ? rawCeiling : PLAYER_QUALITY_CEILING.AUTO;
  suppressedHosts.add(host);
  let prefs: PlayerPreferences;
  try {
    prefs = updatePlayerPreferences({ qualityCeiling: candidate });
  } finally {
    suppressedHosts.delete(host);
  }

  applyQuality(host, prefs.qualityCeiling, { emit: true, announce: true });
  markSynced(host, prefs);
  return prefs.qualityCeiling;
};

const applySubtitleStyle = (host: VideoPlayerHostLike, prefs: PlayerPreferences): void => {
  if (!prefs.subtitleStyle) return;
  host._state = { ...host._state, subtitleStyle: { ...host._state.subtitleStyle, ...prefs.subtitleStyle } };
};

/** Re-applies persisted speed and quality after a new stream/adapter attaches. */
export const applyStoredPlaybackControls = (host: VideoPlayerHostLike): void => {
  const prefs = getPlayerPreferences();
  applySpeed(host, prefs.playbackSpeed, { emit: false, announce: false });
  applyQuality(host, prefs.qualityCeiling, { emit: false, announce: false });
  applySubtitleStyle(host, prefs);
  markSynced(host, prefs);
};

/** Keeps a mounted player synchronized with shared preference changes; returns an idempotent unbind. */
export const bindPlayerPlaybackPreferences = (host: VideoPlayerHostLike): () => void => {
  const initial = getPlayerPreferences();
  applySpeed(host, initial.playbackSpeed, { emit: false, announce: false });
  applyQuality(host, initial.qualityCeiling, { emit: false, announce: false });
  applySubtitleStyle(host, initial);
  markSynced(host, initial);

  const unsubscribe = subscribePlayerPreferences((prefs) => {
    if (suppressedHosts.has(host)) return;
    const previous = syncedPreferences.get(host) ?? { speed: initial.playbackSpeed, ceiling: initial.qualityCeiling };
    if (prefs.playbackSpeed !== previous.speed) {
      applySpeed(host, prefs.playbackSpeed, { emit: true, announce: true });
    }
    if (prefs.qualityCeiling !== previous.ceiling) {
      applyQuality(host, prefs.qualityCeiling, { emit: true, announce: true });
    }
    applySubtitleStyle(host, prefs);

    markSynced(host, prefs);
  });

  return () => {
    unsubscribe();
    syncedPreferences.delete(host);
  };
};

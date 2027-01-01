import {
  normalizeAudioEntries,
  normalizeSubtitleEntries,
  parseStreamIndex,
  toSidecarRoute,
} from './playerTrackBridgeHelpers.ts';
import { createUniversalTrackCoordinator } from './trackCoordinator.ts';
import type {
  PlayerTrackBridge,
  PlayerTrackBridgeDeps,
  PlayerTrackBridgeTrackInput,
  PlayerTrackKind,
  PlayerTrackRenegotiationOptions,
  TrackCoordinatorItemLike,
} from './types/index.ts';

/** Canonical track kinds supported by `createPlayerTrackBridge`. */
export const PLAYER_TRACK_KIND = /*#__PURE__*/ Object.freeze({
  SUBTITLE: 'subtitle',
  AUDIO: 'audio',
} as const);

/** Ordered canonical track kind values for runtime validation. */
export const PLAYER_TRACK_KINDS: readonly PlayerTrackKind[] = /*#__PURE__*/ Object.freeze(
  Object.values(PLAYER_TRACK_KIND),
);

/** Runtime type guard for `PlayerTrackKind`. */
export const isPlayerTrackKind = (value: unknown): value is PlayerTrackKind =>
  typeof value === 'string' && PLAYER_TRACK_KINDS.some((kind) => kind === value);

/** Creates a typed subtitle/audio track-switching bridge over `createUniversalTrackCoordinator`. */
export const createPlayerTrackBridge = <
  TItem extends TrackCoordinatorItemLike = TrackCoordinatorItemLike,
  TDevice = unknown,
  TEventBus = unknown,
>(deps: PlayerTrackBridgeDeps<TItem, TDevice, TEventBus>): PlayerTrackBridge => {
  const coordinator = createUniversalTrackCoordinator<TItem, TDevice, TEventBus>({
    getPlayer: deps.getPlayer,
    ...(deps.getActivePlayingItem ? { getActivePlayingItem: deps.getActivePlayingItem } : {}),
    ...(deps.getPlayerEl ? { getPlayerEl: deps.getPlayerEl } : {}),
    ...(deps.getDeviceContext ? { getDeviceContext: deps.getDeviceContext } : {}),
    ...(deps.eventBus !== undefined ? { eventBus: deps.eventBus } : {}),
    initialAudioDescriptors: normalizeAudioEntries([...(deps.initialAudioDescriptors ?? []), ...(deps.audioTracks ?? [])]),
    initialSubtitleDescriptors: normalizeSubtitleEntries([...(deps.initialSubtitleDescriptors ?? []), ...(deps.subtitleTracks ?? [])]),
    loadSidecarSubtitle: async (descriptor) => {
      const route = toSidecarRoute(descriptor);
      await deps.getPlayerEl?.()?.loadSidecarSubtitle?.(route);
      await deps.onSidecarSubtitle?.(route);
    },
    ...(deps.resolvePlaybackStream
      ? {
          resolvePlaybackStream: (item, opts) => {
            const audioStreamIndex = parseStreamIndex(opts?.audioTrackId);
            const subtitleStreamIndex = parseStreamIndex(opts?.subtitleTrackId);
            const lowMemoryMode = deps.getLowMemoryMode?.() ?? deps.lowMemoryMode;
            const enriched: PlayerTrackRenegotiationOptions = {
              ...(opts ?? {}),
              ...(audioStreamIndex !== undefined ? { audioStreamIndex } : {}),
              ...(subtitleStreamIndex !== undefined ? { subtitleStreamIndex } : {}),
              ...(lowMemoryMode !== undefined ? { lowMemoryMode } : {}),
            };
            return deps.resolvePlaybackStream?.(item, enriched) ?? Promise.resolve(null);
          },
        }
      : {}),
    ...(deps.onDescriptorsUpdated ? { onDescriptorsUpdated: deps.onDescriptorsUpdated } : {}),
  });

  const setTracks = (next: PlayerTrackBridgeTrackInput): void => {
    const audio = normalizeAudioEntries([...(next.audioTrackDescriptors ?? []), ...(next.audioTracks ?? [])]);
    const subtitle = normalizeSubtitleEntries([...(next.subtitleTrackDescriptors ?? []), ...(next.subtitleTracks ?? [])]);
    coordinator.setDescriptors({
      ...(next.audioTrackDescriptors !== undefined || next.audioTracks !== undefined ? { audio } : {}),
      ...(next.subtitleTrackDescriptors !== undefined || next.subtitleTracks !== undefined ? { subtitle } : {}),
    });
  };

  const switchTrack = async (kind: PlayerTrackKind, trackIdOrLabel: string | number): Promise<void> => {
    if (!isPlayerTrackKind(kind)) return;
    if (deps.getActivePlayingItem !== undefined && !deps.getActivePlayingItem()) return;
    if (deps.getPlayerEl !== undefined && !deps.getPlayerEl()) return;

    const target = String(trackIdOrLabel);
    if (kind === PLAYER_TRACK_KIND.SUBTITLE) {
      if (target === 'off' || target === '-1' || target === '') {
        await coordinator.switchSubtitleTrack('off');
        return;
      }
      const matched = coordinator.getSubtitleTrackDescriptors().find((d) => d.id === target || d.label === target);
      await coordinator.switchSubtitleTrack(matched?.label ?? target);
      return;
    }

    const matched = coordinator.getAudioTrackDescriptors().find((d) => d.id === target || d.label === target);
    await coordinator.switchAudioTrack(matched?.label ?? target);
  };

  return {
    coordinator,
    switchTrack,
    setTracks,
    getAudioTrackDescriptors: () => coordinator.getAudioTrackDescriptors(),
    getSubtitleTrackDescriptors: () => coordinator.getSubtitleTrackDescriptors(),
  };
};

import { isImageSubtitleCodec } from '@openwebclient/data-types';
import {
  TRACK_SWITCH_MODE,
  type PlaybackSubtitleTrackDescriptor,
} from '@openwebclient/data-types/backend';
import { createUniversalTrackCoordinator } from './trackCoordinator.ts';
import type {
  PlayerSidecarSubtitleRoute, PlayerTrackBridge, PlayerTrackBridgeDeps,
  PlayerTrackBridgeTrackInput, PlayerTrackKind, PlayerTrackRenegotiationOptions, TrackCoordinatorItemLike,
} from './types/index.ts';

const isAssOrSsaSubtitle = (d: PlaybackSubtitleTrackDescriptor): boolean => {
  const fmt = String(d.format ?? '').trim().toLowerCase();
  const codec = String(d.codec ?? '').trim().toLowerCase();
  const path = (d.url ?? d.fallbackUrls?.[0] ?? '').split('?')[0]?.toLowerCase() ?? '';
  return fmt === 'ass' || fmt === 'ssa' || codec === 'ass' || codec === 'ssa' || path.endsWith('.ass') || path.endsWith('.ssa');
};

const stringDescriptor = (label: string) => ({ id: label, language: '', label, switchMode: TRACK_SWITCH_MODE.IN_BAND });

const normalizeEntries = <T extends { label: string }>(
  entries: ReadonlyArray<T | string> | undefined,
  skipOff: boolean,
  onDescriptor: (entry: T) => T,
  onString: (label: string) => T,
): T[] => {
  if (!entries?.length) return [];
  const seen = new Set<string>();
  const out: T[] = [];

  for (const entry of entries) {
    const isStr = typeof entry === 'string';
    const label = isStr ? entry.trim() : entry.label;
    if (!label || (skipOff && label === 'off') || seen.has(label)) continue;

    seen.add(label);
    out.push(isStr ? onString(label) : onDescriptor(entry));
  }

  return out;
};

const normalizeSubtitles = (entries: ReadonlyArray<PlaybackSubtitleTrackDescriptor | string> | undefined) =>
  normalizeEntries(entries, true, (entry) => {
    const burnIn = Boolean(entry.requiresServerBurnIn || entry.burnedIn || isImageSubtitleCodec(entry.codec));
    const hasSidecar = Boolean(entry.url || entry.fallbackUrls?.length);
    const switchMode = entry.switchMode
      ?? (burnIn ? TRACK_SWITCH_MODE.SERVER_RENEGOTIATE : hasSidecar ? TRACK_SWITCH_MODE.SIDECAR : TRACK_SWITCH_MODE.IN_BAND);
    return { ...entry, ...(burnIn ? { requiresServerBurnIn: true, burnedIn: true } : {}), switchMode };
  }, stringDescriptor);

const toSidecarRoute = (descriptor: PlaybackSubtitleTrackDescriptor | null): PlayerSidecarSubtitleRoute => {
  if (!descriptor) return { assSubtitleUrl: null, subtitlesUrl: null, subtitleFallbackUrls: [], descriptor: null };
  const primaryUrl = descriptor.url ?? descriptor.fallbackUrls?.[0] ?? null;
  const fallbackUrls = descriptor.fallbackUrls ?? (primaryUrl ? [primaryUrl] : []);
  const ass = isAssOrSsaSubtitle(descriptor);
  return { assSubtitleUrl: ass ? primaryUrl : null, subtitlesUrl: ass ? null : primaryUrl, subtitleFallbackUrls: fallbackUrls, descriptor };
};

const parseStreamIndex = (trackId: string | null | undefined): number | undefined => {
  if (trackId === null) return -1;
  if (trackId === undefined || trackId === '') return undefined;
  const normalized = trackId.replace(/^(?:audio|sub)-/, '');
  if (normalized === '') return undefined;
  const parsed = Number(normalized);
  return Number.isInteger(parsed) ? parsed : undefined;
};

/** Canonical track kinds supported by `createPlayerTrackBridge`. */
export const PLAYER_TRACK_KIND = /*#__PURE__*/ Object.freeze({ SUBTITLE: 'subtitle', AUDIO: 'audio' } as const);

/** Ordered canonical track kind values for runtime validation. */
export const PLAYER_TRACK_KINDS: readonly PlayerTrackKind[] = /*#__PURE__*/ Object.freeze(Object.values(PLAYER_TRACK_KIND));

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
    initialAudioDescriptors: normalizeEntries([...(deps.initialAudioDescriptors ?? []), ...(deps.audioTracks ?? [])], false, (e) => e, stringDescriptor),
    initialSubtitleDescriptors: normalizeSubtitles([...(deps.initialSubtitleDescriptors ?? []), ...(deps.subtitleTracks ?? [])]),
    loadSidecarSubtitle: async (descriptor) => {
      const route = toSidecarRoute(descriptor);
      await deps.getPlayerEl?.()?.loadSidecarSubtitle?.(route);
      await deps.onSidecarSubtitle?.(route);
    },
    ...(deps.resolvePlaybackStream ? {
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
    } : {}),
    ...(deps.onDescriptorsUpdated ? { onDescriptorsUpdated: deps.onDescriptorsUpdated } : {}),
  });

  const setTracks = (next: PlayerTrackBridgeTrackInput): void => {
    const audio = normalizeEntries([...(next.audioTrackDescriptors ?? []), ...(next.audioTracks ?? [])], false, (e) => e, stringDescriptor);
    const subtitle = normalizeSubtitles([...(next.subtitleTrackDescriptors ?? []), ...(next.subtitleTracks ?? [])]);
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

  return { coordinator, switchTrack, setTracks, getAudioTrackDescriptors: () => coordinator.getAudioTrackDescriptors(), getSubtitleTrackDescriptors: () => coordinator.getSubtitleTrackDescriptors() };
};

import { createEnumGuard, freezeEnumValues } from '@openwebclient/data-types/account';
import { TRACK_SWITCH_MODE, type PlaybackAudioTrackDescriptor, type PlaybackSubtitleTrackDescriptor, type TrackSwitchMode } from '@openwebclient/data-types/backend';
import { isDriverStubTrackList } from './playerStateMerge.ts';
import type { RenegotiateTrackOptions, TrackCoordinatorDescriptors, TrackCoordinatorItemLike, UniversalTrackCoordinator, UniversalTrackCoordinatorDeps } from './types/index.ts';

/** Closed-world track toggle sentinel values for `createUniversalTrackCoordinator`. */
export const TRACK_TOGGLE_MODE = /*#__PURE__*/ Object.freeze({
  OFF: 'off',
} as const);

/** Canonical track toggle sentinel value (`'off'`). */
export type TrackToggleMode = (typeof TRACK_TOGGLE_MODE)[keyof typeof TRACK_TOGGLE_MODE];

/** Ordered canonical track toggle sentinel values. */
export const TRACK_TOGGLE_MODES: readonly TrackToggleMode[] = freezeEnumValues(TRACK_TOGGLE_MODE);
/** Runtime type guard verifying whether a value is a canonical `TrackToggleMode`. */
export const isTrackToggleMode = createEnumGuard(TRACK_TOGGLE_MODES);

interface SwitchCtx {
  readonly subtitleDescriptor?: PlaybackSubtitleTrackDescriptor | null;
  readonly renegotiateOptions: RenegotiateTrackOptions;
  readonly loadSidecarSubtitle?: (descriptor: PlaybackSubtitleTrackDescriptor | null) => Promise<void>;
  readonly renegotiate: (opts: RenegotiateTrackOptions) => Promise<void>;
}

const TRACK_SWITCH_HANDLERS: Readonly<Record<TrackSwitchMode, (ctx: SwitchCtx) => Promise<void>>> = {
  [TRACK_SWITCH_MODE.IN_BAND]: async () => {},
  [TRACK_SWITCH_MODE.SIDECAR]: async (ctx) => { await ctx.loadSidecarSubtitle?.(ctx.subtitleDescriptor ?? null); },
  [TRACK_SWITCH_MODE.SERVER_RENEGOTIATE]: async (ctx) => { await ctx.renegotiate(ctx.renegotiateOptions); },
};

const pickLabels = (incoming: ReadonlyArray<string> | undefined, fallback: ReadonlyArray<string>, descriptors: ReadonlyArray<{ readonly label: string }>, prefix?: string): string[] => {
  if (incoming && incoming.length > 0 && !isDriverStubTrackList(incoming)) return [...incoming];
  if (descriptors.length > 0) {
    const labels = descriptors.map((d) => d.label);
    return prefix && !labels.includes(prefix) ? [prefix, ...labels] : labels;
  }
  return [...fallback];
};

/** Creates a universal L0 track coordinator preserving authoritative descriptors and dispatching `TRACK_SWITCH_MODE`. */
export const createUniversalTrackCoordinator = <
  TItem extends TrackCoordinatorItemLike = TrackCoordinatorItemLike,
  TDevice = unknown,
  TEventBus = unknown,
>(deps: UniversalTrackCoordinatorDeps<TItem, TDevice, TEventBus>): UniversalTrackCoordinator => {
  let audioDescriptors: ReadonlyArray<PlaybackAudioTrackDescriptor> = deps.initialAudioDescriptors ?? [];
  let subtitleDescriptors: ReadonlyArray<PlaybackSubtitleTrackDescriptor> = deps.initialSubtitleDescriptors ?? [];

  const setDescriptors = (next: TrackCoordinatorDescriptors): void => {
    if (next.audio !== undefined) audioDescriptors = next.audio;
    if (next.subtitle !== undefined) subtitleDescriptors = next.subtitle;
  };

  const renegotiate = async (opts: RenegotiateTrackOptions): Promise<void> => {
    if (deps.renegotiateTrack) { await deps.renegotiateTrack(opts); return; }
    const active = deps.getActivePlayingItem?.() ?? null;
    if (!active || !deps.resolvePlaybackStream) return;

    const player = deps.getPlayer();
    const playerEl = deps.getPlayerEl?.() ?? null;
    const curState = player.getState();
    const wasPaused = curState.status !== 'playing';
    const rawTime = playerEl?._els?.video?.currentTime ?? curState.positionSec;
    const currentTime = typeof rawTime === 'number' && Number.isFinite(rawTime) && rawTime > 0 ? rawTime : 0;

    const info = await deps.resolvePlaybackStream(active, {
      ...(opts.audioTrackId !== undefined ? { audioTrackId: opts.audioTrackId } : {}),
      ...(opts.subtitleTrackId !== undefined ? { subtitleTrackId: opts.subtitleTrackId } : {}),
      ...(currentTime > 0 ? { startTimeSec: currentTime } : {}),
    });
    if (!info) return;

    const descPatch: TrackCoordinatorDescriptors = {
      ...(info.audioTrackDescriptors?.length ? { audio: info.audioTrackDescriptors } : {}),
      ...(info.subtitleTrackDescriptors?.length ? { subtitle: info.subtitleTrackDescriptors } : {}),
    };
    setDescriptors(descPatch);
    deps.onDescriptorsUpdated?.(descPatch);

    const audioTracks = pickLabels(info.audioTracks, curState.audioTracks, audioDescriptors);
    const subtitleTracks = pickLabels(info.subtitleTracks, curState.subtitleTracks, subtitleDescriptors, TRACK_TOGGLE_MODE.OFF);
    const skipSegments = info.skipSegments?.length ? [...info.skipSegments] : curState.item?.skipSegments ? [...curState.item.skipSegments] : undefined;
    const sharedOpts = {
      streamUrl: info.streamUrl ?? active.streamUrl, format: info.format ?? active.streamFormat, audioTracks, subtitleTracks,
      ...(info.assSubtitleUrl !== undefined ? { assSubtitleUrl: info.assSubtitleUrl } : {}),
      ...(info.subtitlesUrl !== undefined ? { subtitlesUrl: info.subtitlesUrl } : {}),
      ...(info.fontAttachmentUrls?.length ? { fontAttachmentUrls: [...info.fontAttachmentUrls] } : {}),
      ...(skipSegments?.length ? { skipSegments } : {}),
    };

    player.load(active, {
      upNextItem: curState.upNextItem,
      playbackInfo: { ...sharedOpts, itemId: active.id, playMethod: info.playMethod ?? curState.playMethod, ...(info.trickplayCues ? { trickplayCues: [...info.trickplayCues] } : {}) },
    });
    if (playerEl) {
      await playerEl.loadMedia({ ...sharedOpts, deviceContext: deps.getDeviceContext?.() ?? null, eventBus: deps.eventBus ?? null, autoplay: !wasPaused, posterUrl: active.posterUrl ?? null, subtitlesText: null });
    }

    const targetAudio = opts.audioTrack ?? curState.audioTrack;
    const targetSub = opts.subtitleTrack ?? curState.subtitleTrack;
    if (targetAudio) player.setAudioTrack(targetAudio);
    if (targetSub) player.setSubtitleTrack(targetSub);
    if (playerEl) playerEl.playerState = { ...(targetAudio ? { audioTrack: targetAudio } : {}), ...(targetSub ? { subtitleTrack: targetSub } : {}) };
    if (currentTime > 0) player.seek(currentTime);
  };

  const resolveAudioId = (label: string | undefined): string | undefined => label ? audioDescriptors.find((t) => t.label === label)?.id : undefined;
  const resolveSubId = (label: string | undefined): string | null | undefined => !label || label === TRACK_TOGGLE_MODE.OFF ? null : subtitleDescriptors.find((t) => t.label === label)?.id;

  const switchAudioTrack = async (label: string): Promise<void> => {
    const player = deps.getPlayer();
    player.setAudioTrack(label);
    const chosen = audioDescriptors.find((t) => t.label === label);
    const activeSubId = resolveSubId(player.getState().subtitleTrack);
    await TRACK_SWITCH_HANDLERS[chosen?.switchMode ?? TRACK_SWITCH_MODE.IN_BAND]({
      renegotiateOptions: { ...(chosen?.id !== undefined ? { audioTrackId: chosen.id } : {}), ...(activeSubId !== undefined ? { subtitleTrackId: activeSubId } : {}), audioTrack: label },
      renegotiate,
    });
  };

  const switchSubtitleTrack = async (label: string): Promise<void> => {
    const player = deps.getPlayer();
    player.setSubtitleTrack(label);
    const hadBurnedIn = subtitleDescriptors.some((t) => t.burnedIn);
    const activeAudioId = resolveAudioId(player.getState().audioTrack);

    if (label === TRACK_TOGGLE_MODE.OFF) {
      await deps.loadSidecarSubtitle?.(null);
      await TRACK_SWITCH_HANDLERS[hadBurnedIn ? TRACK_SWITCH_MODE.SERVER_RENEGOTIATE : TRACK_SWITCH_MODE.IN_BAND]({
        renegotiateOptions: { ...(activeAudioId !== undefined ? { audioTrackId: activeAudioId } : {}), subtitleTrackId: null, subtitleTrack: TRACK_TOGGLE_MODE.OFF },
        renegotiate,
      });
      return;
    }

    const chosen = subtitleDescriptors.find((t) => t.label === label);
    const mode: TrackSwitchMode = hadBurnedIn ? TRACK_SWITCH_MODE.SERVER_RENEGOTIATE : (chosen?.switchMode ?? (chosen ? TRACK_SWITCH_MODE.SIDECAR : TRACK_SWITCH_MODE.IN_BAND));
    await TRACK_SWITCH_HANDLERS[mode]({
      subtitleDescriptor: chosen ?? null,
      renegotiateOptions: { ...(activeAudioId !== undefined ? { audioTrackId: activeAudioId } : {}), subtitleTrackId: chosen?.id ?? null, subtitleTrack: label },
      ...(deps.loadSidecarSubtitle ? { loadSidecarSubtitle: deps.loadSidecarSubtitle } : {}),
      renegotiate,
    });
  };

  return {
    getAudioTrackDescriptors: () => audioDescriptors, getSubtitleTrackDescriptors: () => subtitleDescriptors, setDescriptors,
    resolveAudioTrackLabels: (driverTracks) => pickLabels(driverTracks, [], audioDescriptors),
    resolveSubtitleTrackLabels: (driverTracks) => pickLabels(driverTracks, [], subtitleDescriptors, TRACK_TOGGLE_MODE.OFF),
    switchAudioTrack, switchSubtitleTrack, renegotiate,
  };
};

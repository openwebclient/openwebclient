/** SyncPlay WebSocket event kinds reconciled against the local media clock. */
export type SyncPlayEventKind = 'PlayPause' | 'Seek' | 'Buffering' | 'GroupUpdate';

/** Canonical transport state of a SyncPlay group. */
export type SyncPlayTransportState = 'Playing' | 'Paused' | 'Buffering' | 'Idle';

/** Deterministic local player correction action emitted by `reconcileSyncPlayState`. */
export type SyncPlayReconcileAction = 'none' | 'play' | 'pause' | 'buffer-wait' | 'seek' | 'playback-rate';

/** Local playback clock snapshot supplied by the media player for drift calculation. */
export interface SyncPlayClockSnapshot {
  readonly localPositionSec: number;
  readonly localPaused: boolean;
  readonly localPlaybackRate?: number;
  readonly nowMs?: number;
  readonly serverClockOffsetMs?: number;
}

/** Tunable thresholds for SyncPlay drift correction (seek vs. playbackRate). */
export interface SyncPlayReconcileConfig {
  readonly driftThresholdMs?: number;
  readonly hardSeekThresholdMs?: number;
  readonly maxPlaybackRateDelta?: number;
}

/** Normalized SyncPlay event input parsed from WS frames or group list snapshots. */
export interface SyncPlayIncomingEvent {
  readonly kind: SyncPlayEventKind;
  readonly groupId?: string | null;
  readonly groupName?: string | null;
  readonly playlistItemId?: string | null;
  readonly targetState?: SyncPlayTransportState;
  readonly positionTicks?: number;
  readonly whenIso?: string | null;
  readonly participants?: readonly string[];
  readonly reason?: string;
}

/** Deterministic local player correction plan emitted by `reconcileSyncPlayState`. */
export interface SyncPlayReconcilePlan {
  readonly kind: SyncPlayEventKind;
  readonly groupId: string | null;
  readonly playlistItemId: string | null;
  readonly targetState: SyncPlayTransportState;
  readonly targetPositionSec: number;
  readonly elapsedSinceWhenMs: number;
  readonly driftMs: number;
  readonly action: SyncPlayReconcileAction;
  readonly seekToSec: number | null;
  readonly playbackRate: number;
  readonly shouldPause: boolean;
  readonly shouldPlay: boolean;
  readonly reason: string;
}

/** Tracked SyncPlay room state persisted across live WS updates and reconnects. */
export interface SyncPlayRoomState {
  readonly groupId: string | null;
  readonly groupName: string | null;
  readonly state: SyncPlayTransportState;
  readonly playlistItemId: string | null;
  readonly positionTicks: number;
  readonly whenIso: string | null;
  readonly lastUpdatedMs: number;
  readonly participants: readonly string[];
  readonly pendingBuffering: boolean;
}

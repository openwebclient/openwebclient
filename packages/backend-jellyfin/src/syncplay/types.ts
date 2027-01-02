import type {
  SYNCPLAY_EVENT_KIND,
  SYNCPLAY_RECONCILE_ACTION,
  SYNCPLAY_TRANSPORT_STATE,
} from './constants.ts';

/** SyncPlay WebSocket event kinds reconciled against the local media clock. */
export type SyncPlayEventKind = (typeof SYNCPLAY_EVENT_KIND)[keyof typeof SYNCPLAY_EVENT_KIND];

/** Canonical transport state of a SyncPlay group. */
export type SyncPlayTransportState = (typeof SYNCPLAY_TRANSPORT_STATE)[keyof typeof SYNCPLAY_TRANSPORT_STATE];

/** Deterministic local player correction action emitted by `reconcileSyncPlayState`. */
export type SyncPlayReconcileAction = (typeof SYNCPLAY_RECONCILE_ACTION)[keyof typeof SYNCPLAY_RECONCILE_ACTION];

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

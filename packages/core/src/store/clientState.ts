import type {
  ClientStateLike,
  ReactiveRuntimeConfigSlice,
  RuntimeConfigSnapshotLike,
} from '@openwebclient/data-types/reactive-config';

export type { RuntimeConfigSnapshotLike };

/** Root reactive store state schema shared across navigation, auth, catalog, playback, and settings. */
export interface ClientState extends ClientStateLike {
  runtimeConfig?: ReactiveRuntimeConfigSlice | RuntimeConfigSnapshotLike | null;
}

export {
  handleServerActionEvent,
  handleServerAuthEvent,
  probeActiveServerEntry,
  type AuthenticatedServerPayload,
  type SwitcherErrorBanner,
  type SwitcherHostState,
} from './lazySwitcherHandlers.ts';
export {
  SERVER_PROBE_ERROR_REGISTRY,
  mapAuthErrorToUserSafe,
  mapProbeErrorToUserSafe,
  type MappedServerError,
  type ServerProbeErrorDescriptor,
} from './serverErrorMapper.ts';
export {
  DEFAULT_SERVERS_STORAGE_KEY,
  createServerConnectionStore,
  type ServerConnectionStore,
} from './serverConnectionStore.ts';
export {
  classifyServerProbeError,
  normalizeServerUrl,
  probeServerHealth,
  type ServerHealthFetchLike,
} from './serverHealthProbe.ts';
export {
  readPersistedServerState,
  writePersistedServerState,
  type PersistedServerState,
  type ServerStorageLike,
} from './serverStorage.ts';
export {
  createServerProfileStore,
  type ServerProfileStore,
  type ServerProfileStoreOptions,
} from './serverProfileStore.ts';
export {
  createServerSwitchController,
  type ServerSwitchControllerOptions,
} from './serverSwitchController.ts';
export type {
  ConnectionStepPhase,
  ManagedServerProfile,
  QuickConnectPollResult,
  QuickConnectStartResult,
  RedactedServerSummary,
  SaveCustomServerInput,
  ServerAuthResult,
  ServerAuthState,
  ServerAuthUser,
  ServerConnectionStorageLike,
  ServerProbeErrorCode,
  ServerProbeResult,
  ServerProviderFlavor,
  ServerSwitchController,
} from './types.ts';

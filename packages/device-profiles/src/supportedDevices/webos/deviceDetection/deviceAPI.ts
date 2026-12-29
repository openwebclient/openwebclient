import type { RuntimeGlobalLike } from '@openwebclient/data-types/device';

export const getIsWebOSAPIPresent = (
  runtimeGlobal: RuntimeGlobalLike | null | undefined =
    typeof window !== 'undefined' ? window : null,
): boolean => Boolean(runtimeGlobal?.webOS || runtimeGlobal?.PalmSystem);

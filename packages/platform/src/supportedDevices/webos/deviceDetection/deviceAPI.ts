import type { RuntimeGlobalLike } from '#src/types';

export const getIsWebOSAPIPresent = (
  runtimeGlobal: RuntimeGlobalLike | null | undefined =
    typeof window !== 'undefined' ? window : null,
): boolean => Boolean(runtimeGlobal?.webOS || runtimeGlobal?.PalmSystem);

import type { RuntimeGlobalLike } from '#src/types';

export const getIsVidaaAPIPresent = (
  runtimeGlobal: RuntimeGlobalLike | null | undefined =
    typeof window !== 'undefined' ? window : null,
): boolean => Boolean(runtimeGlobal?.Hisense_GetFirmWareVersion || runtimeGlobal?.VIDAA);

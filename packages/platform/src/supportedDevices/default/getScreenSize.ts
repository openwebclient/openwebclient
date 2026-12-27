import type { RuntimeGlobalLike } from '#src/types';

export function getScreenSize(
  runtimeGlobal: RuntimeGlobalLike | null | undefined =
    typeof window !== 'undefined' ? window : null,
): { width: number; height: number } {
  return {
    width: runtimeGlobal?.innerWidth || runtimeGlobal?.screen?.width || 1920,
    height: runtimeGlobal?.innerHeight || runtimeGlobal?.screen?.height || 1080,
  };
}

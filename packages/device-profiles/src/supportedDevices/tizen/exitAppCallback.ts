import type { ExitAppResult, RuntimeGlobalLike } from '@openwebclient/data-types/device';

export const createTizenExitAppCallback = (
  runtimeGlobal: RuntimeGlobalLike | null | undefined =
    typeof window !== 'undefined' ? window : null,
): () => ExitAppResult => {
  return (): ExitAppResult => {
    try {
      const currentApp = runtimeGlobal?.tizen?.application?.getCurrentApplication?.();
      if (currentApp?.exit) {
        currentApp.exit();
        return { exited: true, reason: 'tizen.application.exit' };
      }
    } catch (error: unknown) {
      console.warn('exitTizenApp failed:', error);
    }
    return { exited: false, reason: 'Tizen runtime API unavailable.' };
  };
};

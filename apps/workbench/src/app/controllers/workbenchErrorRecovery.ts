import type { ClientRouter } from '@build-once-spa/client-router';
import { getEventDetailRecord, readRecordString } from '@openwebclient/ui-kit/dom-utils';

/** Dependencies for handling `<sbc-error-screen>` recovery CTAs in Workbench. */
export interface WorkbenchErrorRecoveryDeps {
  readonly router: ClientRouter;
  readonly onDisconnectSession?: () => void;
}

const resolveReauthNextPath = (currentPath: string): string => {
  if (!currentPath || currentPath.startsWith('/error') || currentPath.startsWith('/session-expired')) return '/';
  return currentPath;
};

/** Binds `sbc-error-recovery` on `document` for `reauth`, `reconnect`, `home`, and `retry` CTAs. */
export const bindErrorRecoveryEvent = (deps: WorkbenchErrorRecoveryDeps): (() => void) => {
  const onErrorRecovery: EventListener = (e) => {
    const action = readRecordString(getEventDetailRecord(e), 'action');
    if (!action) return;

    if (action === 'reauth' || action === 'reconnect') {
      const nextPath = resolveReauthNextPath(deps.router.getCurrent().path);
      deps.router.navigate(`/settings?tab=servers&reauth=1&next=${encodeURIComponent(nextPath)}`);
      return;
    }

    if (action === 'home') {
      deps.onDisconnectSession?.();
      deps.router.navigate('/');
      return;
    }

    if (action === 'retry') {
      deps.router.resolveCurrent();
    }
  };

  document.addEventListener('sbc-error-recovery', onErrorRecovery);
  return () => {
    document.removeEventListener('sbc-error-recovery', onErrorRecovery);
  };
};

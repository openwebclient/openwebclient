import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  TV_BACK_KEY_CODES,
  bindAppVisibilityLifecycle,
  createTvExitConfirmationGuard,
} from '../tvLifecycle.ts';

describe('app-kit/shell/tvLifecycle', () => {
  it('enforces TV exit confirmation guard across nested, modal, root, and OEM exit paths', () => {
    assert.deepEqual(TV_BACK_KEY_CODES, { tizen: 10009, webos: 461 });
    let restored = 0;
    let exitedCustom = 0;

    const guard = createTvExitConfirmationGuard({
      rootRoute: '/',
      onRestoreFocus: () => { restored += 1; },
      exitApp: () => { exitedCustom += 1; },
    });

    assert.equal(guard.handleBack('/details/1', true).action, 'close-modal');
    assert.equal(guard.handleBack('/details/1', false).action, 'navigate-back');
    assert.equal(guard.handleBack('/', false).action, 'open-exit-dialog');
    assert.equal(guard.isExitDialogOpen(), true);
    assert.equal(guard.handleBack('/', false).action, 'cancel-exit-dialog');
    assert.equal(restored, 1);
    assert.equal(guard.confirmExit(), 'custom');
    assert.equal(exitedCustom, 1);

    let tizenExited = 0;
    const tizenGuard = createTvExitConfirmationGuard({
      runtimeGlobal: { tizen: { application: { getCurrentApplication: () => ({ exit: () => { tizenExited += 1; } }) } } },
    });
    assert.equal(tizenGuard.confirmExit(), 'tizen');
    assert.equal(tizenExited, 1);

    let webosBacked = 0;
    const webosGuard = createTvExitConfirmationGuard({
      runtimeGlobal: { webOS: { platformBack: () => { webosBacked += 1; } } },
    });
    assert.equal(webosGuard.confirmExit(), 'webos');
    assert.equal(webosBacked, 1);
    assert.equal(createTvExitConfirmationGuard({ runtimeGlobal: {} }).confirmExit(), 'none');
  });

  it('deduplicates visibility suspend/resume transitions and cleans up listeners on destroy', () => {
    const docListeners = new Map<string, () => void>();
    const winListeners = new Map<string, () => void>();
    let hidden = false;
    let suspends = 0;
    let resumes = 0;

    const handle = bindAppVisibilityLifecycle({
      onSuspend: () => { suspends += 1; },
      onResume: () => { resumes += 1; },
      documentTarget: {
        get hidden() { return hidden; },
        get visibilityState() { return hidden ? 'hidden' : 'visible'; },
        addEventListener(type, fn) { docListeners.set(type, fn); },
        removeEventListener(type) { docListeners.delete(type); },
      },
      windowTarget: {
        addEventListener(type, fn) { winListeners.set(type, fn); },
        removeEventListener(type) { winListeners.delete(type); },
      },
    });

    assert.equal(handle.isSuspended(), false);
    hidden = true;
    docListeners.get('visibilitychange')?.();
    winListeners.get('pagehide')?.();
    assert.equal(suspends, 1);
    assert.equal(handle.isSuspended(), true);

    hidden = false;
    docListeners.get('visibilitychange')?.();
    assert.equal(resumes, 1);
    assert.equal(handle.isSuspended(), false);

    handle.destroy();
    handle.destroy();
    assert.equal(docListeners.size, 0);
    assert.equal(winListeners.size, 0);
  });
});

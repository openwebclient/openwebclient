import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createAppLifecycleGuard } from '#device-profiles/oemHooks/appLifecycleGuard';

describe('createAppLifecycleGuard', () => {
  it('emits platform:suspend and platform:resume on visibilitychange, pagehide, and window focus', () => {
    const bus = createEventBus();
    const events: string[] = [];
    bus.on('platform:suspend', () => events.push('suspend'));
    bus.on('platform:resume', () => events.push('resume'));

    const docListeners = new Map<string, () => void>();
    const winListeners = new Map<string, () => void>();
    const doc = {
      hidden: false,
      visibilityState: 'visible',
      addEventListener: (t: string, fn: () => void) => { docListeners.set(t, fn); },
      removeEventListener: (t: string) => { docListeners.delete(t); },
    };
    const win = {
      addEventListener: (t: string, fn: () => void) => { winListeners.set(t, fn); },
      removeEventListener: (t: string) => { winListeners.delete(t); },
    };

    const guard = createAppLifecycleGuard({ eventBus: bus, documentTarget: doc, windowTarget: win });
    const stop = guard.start();
    assert.equal(guard.isSuspended(), false);

    doc.hidden = true;
    doc.visibilityState = 'hidden';
    docListeners.get('visibilitychange')?.();
    assert.equal(guard.isSuspended(), true);

    doc.hidden = false;
    doc.visibilityState = 'visible';
    winListeners.get('focus')?.();
    assert.equal(guard.isSuspended(), false);

    winListeners.get('pagehide')?.();
    assert.equal(guard.isSuspended(), true);
    assert.deepEqual(events, ['suspend', 'resume', 'suspend']);

    stop();
    assert.equal(docListeners.size, 0);
    assert.equal(winListeners.size, 0);
  });

  it('supports legacy webkitvisibilitychange, deduplicates suspends, and ignores focus while hidden', () => {
    const callbacks: string[] = [];
    const docListeners = new Map<string, () => void>();
    const winListeners = new Map<string, () => void>();
    const doc = {
      hidden: true,
      visibilityState: 'hidden',
      addEventListener: (t: string, fn: () => void) => { docListeners.set(t, fn); },
      removeEventListener: (t: string) => { docListeners.delete(t); },
    };
    const win = {
      addEventListener: (t: string, fn: () => void) => { winListeners.set(t, fn); },
      removeEventListener: (t: string) => { winListeners.delete(t); },
    };

    const guard = createAppLifecycleGuard({
      documentTarget: doc,
      windowTarget: win,
      onSuspend: (r) => callbacks.push(`suspend:${r}`),
      onResume: (r) => callbacks.push(`resume:${r}`),
    });
    assert.equal(guard.isSuspended(), true);
    guard.start();

    winListeners.get('focus')?.();
    assert.equal(guard.isSuspended(), true);
    assert.deepEqual(callbacks, []);

    doc.hidden = false;
    doc.visibilityState = 'visible';
    docListeners.get('webkitvisibilitychange')?.();
    assert.equal(guard.isSuspended(), false);

    doc.hidden = true;
    doc.visibilityState = 'hidden';
    docListeners.get('webkitvisibilitychange')?.();
    winListeners.get('pagehide')?.(); // deduplicated
    assert.deepEqual(callbacks, ['resume:visibility-visible', 'suspend:visibility-hidden']);

    guard.stop();
    guard.stop(); // idempotent
  });
});

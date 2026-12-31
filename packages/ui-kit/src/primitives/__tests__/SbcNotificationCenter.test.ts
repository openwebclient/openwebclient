import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_NOTIFICATION_AUTO_DISMISS_MS,
  NOTIFICATION_AUTO_DISMISS_ATTR,
  SbcNotificationCenter,
} from '../SbcNotificationCenter.ts';
import { mountComponent } from '#test-harness';

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

describe('SbcNotificationCenter', () => {
  it('displays alerts and emits sbc-dismiss-notification', () => {
    const { el, root, dispatched } = mountComponent(SbcNotificationCenter, {
      props: { notifications: [{ id: 'n-1', message: 'Saved offline' }] },
    });
    assert.match(root.innerHTML, /Saved offline/);
    assert.match(root.innerHTML, /:host\{position:fixed/);
    assert.match(root.innerHTML, /pointer-events:auto/);
    assert.match(root.innerHTML, /\.toast span\{flex:1 1 auto;min-width:0;overflow-wrap:break-word\}/);
    assert.match(root.innerHTML, /button\{flex-shrink:0;white-space:nowrap;/);
    root.querySelector('button[data-id="n-1"]')?.click();
    assert.deepEqual(dispatched[0], { type: 'sbc-dismiss-notification', detail: { id: 'n-1' } });
    el.disconnectedCallback();
  });

  it('uses a constant default and allows configuring the auto-dismiss delay', () => {
    const { el, root, dispatched } = mountComponent(SbcNotificationCenter);
    assert.equal(el.autoDismissMs, DEFAULT_NOTIFICATION_AUTO_DISMISS_MS);
    el.autoDismissMs = 10;
    assert.equal(el.getAttribute(NOTIFICATION_AUTO_DISMISS_ATTR), '10');
    el.notifications = [{ id: 'n-2', message: 'Auto dismiss' }];
    assert.match(root.innerHTML, /Auto dismiss/);
    return wait(30).then(() => {
      assert.equal(root.innerHTML.includes('Auto dismiss'), false);
      assert.deepEqual(dispatched[0], { type: 'sbc-dismiss-notification', detail: { id: 'n-2' } });
      el.disconnectedCallback();
    });
  });

  it('honors auto-dismiss-ms=0 and clears pending timers on disconnect', async () => {
    const disabled = mountComponent(SbcNotificationCenter, {
      attrs: { [NOTIFICATION_AUTO_DISMISS_ATTR]: '0' },
      props: { notifications: [{ id: 'n-3', message: 'Pinned' }] },
    });
    await wait(20);
    assert.equal(disabled.dispatched.length, 0);
    assert.match(disabled.root.innerHTML, /Pinned/);
    disabled.el.disconnectedCallback();

    const pending = mountComponent(SbcNotificationCenter, {
      attrs: { [NOTIFICATION_AUTO_DISMISS_ATTR]: '15' },
      props: { notifications: [{ id: 'n-4', message: 'Closing' }] },
    });
    pending.el.disconnectedCallback();
    await wait(30);
    assert.equal(pending.dispatched.length, 0);
  });
});

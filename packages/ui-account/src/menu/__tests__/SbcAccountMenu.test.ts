import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ACCOUNT_ACTION_KIND, ACCOUNT_SESSION_KIND, type AccountMenuContract } from '@openwebclient/data-types/account';
import { mountComponent } from '#test-harness';
import {
  ACCOUNT_MENU_CLOSE_REASON,
  ACCOUNT_MENU_CLOSE_REASONS,
  ACCOUNT_MENU_EVENT,
  ACCOUNT_MENU_EVENT_NAMES,
  SbcAccountMenu,
  isAccountMenuCloseReason,
  isAccountMenuEventName,
} from '@openwebclient/ui-account';

const baseContract: AccountMenuContract = {
  sessionKind: ACCOUNT_SESSION_KIND.AUTHENTICATED,
  identity: { displayName: 'Alex Rivera', subtitle: 'Jellyfin • Living Room', initials: 'AR' },
  profiles: [{ id: 'p-1', name: 'Alex Rivera', active: true }],
  primaryAction: { kind: ACCOUNT_ACTION_KIND.MANAGE_CONNECTION, label: 'Switch Server' },
  links: [{ label: 'Profiles', path: '/profiles' }, { label: 'Settings', path: '/settings' }],
  appVersion: '0.1.34',
};

describe('SbcAccountMenu', () => {
  it('freezes ACCOUNT_MENU_EVENT_NAMES and ACCOUNT_MENU_CLOSE_REASON with runtime guards', () => {
    assert.equal(Object.isFrozen(ACCOUNT_MENU_EVENT), true);
    assert.equal(Object.isFrozen(ACCOUNT_MENU_EVENT_NAMES), true);
    assert.deepEqual(ACCOUNT_MENU_EVENT_NAMES, ['sbc-account-action', 'sbc-account-close']);
    for (const evName of ACCOUNT_MENU_EVENT_NAMES) assert.equal(isAccountMenuEventName(evName), true);
    assert.equal(isAccountMenuEventName('sbc-unknown'), false);

    assert.equal(Object.isFrozen(ACCOUNT_MENU_CLOSE_REASON), true);
    assert.equal(Object.isFrozen(ACCOUNT_MENU_CLOSE_REASONS), true);
    assert.deepEqual(ACCOUNT_MENU_CLOSE_REASONS, ['escape', 'outside', 'action']);
    for (const reason of ACCOUNT_MENU_CLOSE_REASONS) assert.equal(isAccountMenuCloseReason(reason), true);
    assert.equal(isAccountMenuCloseReason('timeout'), false);
  });

  it('hides profile switcher when profiles.length <= 1 and renders identity, CTA, links, and <sbc-app-version>', () => {
    const { el, root } = mountComponent(SbcAccountMenu);
    el.contract = baseContract;
    el.open = true;

    assert.equal(root.querySelector('[role="menu"]')?.getAttribute('aria-label'), 'Account menu');
    assert.ok(root.innerHTML.includes('Alex Rivera'));
    assert.ok(root.innerHTML.includes('Jellyfin • Living Room'));
    assert.equal(root.querySelector('[data-section="profiles"]'), null);
    assert.ok(root.querySelector('sbc-app-version'));
  });

  it('shows quick profile switcher only when profiles.length > 1 and emits frozen ACCOUNT_MENU_EVENT', () => {
    const { el, root, dispatched } = mountComponent(SbcAccountMenu);
    el.contract = {
      ...baseContract,
      profiles: [
        { id: 'p-1', name: 'Alex Rivera', active: true },
        { id: 'p-2', name: 'Kids', active: false },
      ],
    };
    el.open = true;

    assert.ok(root.querySelector('[data-section="profiles"]'));
    const switchBtn = root.querySelector('[data-profile-id="p-2"]') as HTMLElement | null;
    assert.ok(switchBtn);
    switchBtn.click();

    assert.equal(el.open, false);
    assert.equal(dispatched.some((e) => e.type === ACCOUNT_MENU_EVENT.CLOSE), true);
    const actionEv = dispatched.find((e) => e.type === ACCOUNT_MENU_EVENT.ACTION);
    assert.deepEqual(actionEv?.detail, { kind: ACCOUNT_ACTION_KIND.SWITCH_PROFILE, profileId: 'p-2' });
  });

  it('closes and emits sbc-account-close on Escape key', () => {
    const listeners = new Map<string, Set<(ev: unknown) => void>>();
    const prevDoc = (globalThis as { document?: unknown }).document;
    (globalThis as { document?: unknown }).document = {
      addEventListener: (t: string, fn: (ev: unknown) => void) => {
        if (!listeners.has(t)) listeners.set(t, new Set());
        listeners.get(t)!.add(fn);
      },
      removeEventListener: (t: string, fn: (ev: unknown) => void) => { listeners.get(t)?.delete(fn); },
    };
    try {
      const { el, dispatched } = mountComponent(SbcAccountMenu);
      el.contract = baseContract;
      el.open = true;

      for (const fn of listeners.get('keydown') ?? []) fn({ type: 'keydown', key: 'Escape', preventDefault: () => {} });
      assert.equal(el.open, false);
      assert.equal(dispatched.some((e) => e.type === ACCOUNT_MENU_EVENT.CLOSE), true);

      el.contract = { ...baseContract, sessionKind: ACCOUNT_SESSION_KIND.EXPIRED, links: [] };
      el.open = true;
      for (const fn of listeners.get('click') ?? []) fn({ type: 'click', target: {} });
      assert.equal(el.open, false);
      assert.equal(el.contract?.sessionKind, ACCOUNT_SESSION_KIND.EXPIRED);
      el.attributeChangedCallback('open');
      el.disconnectedCallback();
    } finally {
      if (prevDoc === undefined) delete (globalThis as { document?: unknown }).document;
      else (globalThis as { document?: unknown }).document = prevDoc;
    }
  });

  it('renders empty style-only markup when closed and lifts open z-index above NAV_BAR/DEVTOOLS_DOCK', () => {
    const { el, root } = mountComponent(SbcAccountMenu);
    el.contract = baseContract;

    assert.equal(root.querySelector('.menu'), null);
    assert.ok(root.innerHTML.includes(':host{display:none;pointer-events:none;'));
    assert.ok(root.innerHTML.includes(':host([open]){display:block;pointer-events:auto;position:fixed;top:58px;right:16px;z-index:75}'));

    el.open = true;
    assert.ok(root.querySelector('.menu'));
    el.close(ACCOUNT_MENU_CLOSE_REASON.ACTION);
    assert.equal(root.querySelector('.menu'), null);
  });
});

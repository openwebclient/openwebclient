import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AUTH_FLOW_FIELD_TYPE, type AuthFlowPlugin } from '@openwebclient/data-types/account';
import { mountComponent } from '#test-harness';
import {
  STEP_FLOW_CLOSE_REASON,
  STEP_FLOW_CLOSE_REASONS,
  STEP_FLOW_EVENT,
  STEP_FLOW_EVENT_NAMES,
  SbcStepFlowModal,
  isStepFlowCloseReason,
  isStepFlowEventName,
  type StepFlowHistoryPort,
} from '@openwebclient/ui-account';

const createMockHistory = (): StepFlowHistoryPort & { pushed: unknown[]; triggerPop: () => void } => {
  const listeners = new Set<(ev: Event) => void>();
  const pushed: unknown[] = [];
  return {
    pushed,
    pushState: (data) => { pushed.push(data); },
    back: () => {
      pushed.pop();
      for (const fn of listeners) fn(new Event('popstate'));
    },
    addPopStateListener: (fn) => { listeners.add(fn); },
    removePopStateListener: (fn) => { listeners.delete(fn); },
    triggerPop: () => {
      pushed.pop();
      for (const fn of listeners) fn(new Event('popstate'));
    },
  };
};

const createTwoStepPlugin = (onComplete?: () => void): AuthFlowPlugin<{ url?: string }> => ({
  id: 'test-flow',
  title: 'Test Flow',
  initialContext: () => ({}),
  steps: [
    {
      id: 'step-1',
      title: 'Step One',
      primaryActionLabel: 'Next',
      fields: [{ name: 'url', label: 'Server URL', type: AUTH_FLOW_FIELD_TYPE.URL }],
      validateAndAdvance: (values, ctx) => {
        if (!values['url']?.startsWith('https://')) return { ok: false, error: 'HTTPS URL required.' };
        ctx.url = values['url'];
        return { ok: true };
      },
    },
    {
      id: 'step-2',
      title: 'Step Two',
      primaryActionLabel: 'Finish',
      fields: [{ name: 'token', label: 'Token', type: AUTH_FLOW_FIELD_TYPE.TEXT }],
      validateAndAdvance: (values) => (values['token'] ? { ok: true } : { ok: false, error: 'Token required.' }),
    },
  ],
  ...(onComplete ? { onComplete } : {}),
});

describe('SbcStepFlowModal', () => {
  it('freezes STEP_FLOW_EVENT and STEP_FLOW_CLOSE_REASON with runtime guards', () => {
    assert.equal(Object.isFrozen(STEP_FLOW_EVENT), true);
    assert.equal(Object.isFrozen(STEP_FLOW_EVENT_NAMES), true);
    assert.deepEqual(STEP_FLOW_EVENT_NAMES, ['sbc-step-flow-open', 'sbc-step-flow-close', 'sbc-step-flow-complete']);
    for (const evName of STEP_FLOW_EVENT_NAMES) assert.equal(isStepFlowEventName(evName), true);
    assert.equal(isStepFlowEventName('sbc-step-flow-error'), false);

    assert.equal(Object.isFrozen(STEP_FLOW_CLOSE_REASON), true);
    assert.equal(Object.isFrozen(STEP_FLOW_CLOSE_REASONS), true);
    assert.deepEqual(STEP_FLOW_CLOSE_REASONS, ['close-button', 'backdrop', 'escape', 'back-root', 'complete', 'programmatic']);
    for (const reason of STEP_FLOW_CLOSE_REASONS) assert.equal(isStepFlowCloseReason(reason), true);
    assert.equal(isStepFlowCloseReason('unknown'), false);
  });

  it('blocks forward progression on failed step, displays inline error, and preserves user input', async () => {
    const { el, root } = mountComponent(SbcStepFlowModal);
    el.historyPort = createMockHistory();
    el.openFlow(createTwoStepPlugin());

    assert.equal(root.querySelector('[role="dialog"]')?.getAttribute('aria-modal'), 'true');
    const urlInput = root.querySelector('input[name="url"]');
    if (urlInput) urlInput.value = 'http://bad-url';
    root.querySelector('form')?.dispatchEvent({ type: 'submit', preventDefault: () => {} });
    await new Promise((r) => setTimeout(r, 0));

    assert.ok(root.innerHTML.includes('Step One'));
    assert.ok(root.querySelector('[role="alert"]'));
    assert.ok(root.innerHTML.includes('HTTPS URL required.'));
    assert.equal(root.querySelector('input[name="url"]')?.getAttribute('value'), 'http://bad-url');
  });

  it('integrates Back (<-) and popstate to step k -> k-1 and closes on step 0 without losing route', async () => {
    const history = createMockHistory();
    const { el, root } = mountComponent(SbcStepFlowModal);
    el.historyPort = history;
    let completed = false;
    el.openFlow(createTwoStepPlugin(() => { completed = true; }));
    assert.ok(el.plugin);

    const urlInput = root.querySelector('input[name="url"]');
    if (urlInput) urlInput.value = 'https://jf.example.com';
    root.querySelector('form')?.dispatchEvent({ type: 'submit', preventDefault: () => {} });
    await new Promise((r) => setTimeout(r, 0));
    assert.ok(root.innerHTML.includes('Step Two'));
    assert.equal(history.pushed.length, 2);

    root.querySelector('[data-flow-back]')?.click();
    assert.ok(root.innerHTML.includes('Step One'));
    assert.equal(el.open, true);

    if (urlInput) urlInput.value = 'https://jf.example.com';
    root.querySelector('form')?.dispatchEvent({ type: 'submit', preventDefault: () => {} });
    await new Promise((r) => setTimeout(r, 0));
    const tokInput = root.querySelector('input[name="token"]');
    if (tokInput) tokInput.value = 'abc';
    root.querySelector('form')?.dispatchEvent({ type: 'submit', preventDefault: () => {} });
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(completed, true);
    assert.equal(el.open, false);

    el.openFlow(createTwoStepPlugin());
    history.triggerPop();
    assert.equal(el.open, false);
  });

  it('dismisses via Escape and restores focus to previous element', () => {
    let focused = false;
    const prevActive = { focus: () => { focused = true; } };
    const listeners = new Map<string, Set<(ev: unknown) => void>>();
    const prevDoc = (globalThis as { document?: unknown }).document;
    (globalThis as { document?: unknown }).document = {
      activeElement: prevActive,
      addEventListener: (t: string, fn: (ev: unknown) => void) => {
        if (!listeners.has(t)) listeners.set(t, new Set());
        listeners.get(t)!.add(fn);
      },
      removeEventListener: (t: string, fn: (ev: unknown) => void) => { listeners.get(t)?.delete(fn); },
    };
    try {
      const { el, dispatched } = mountComponent(SbcStepFlowModal);
      el.historyPort = createMockHistory();
      el.openFlow(createTwoStepPlugin());
      for (const fn of listeners.get('keydown') ?? []) fn({ type: 'keydown', key: 'Escape', preventDefault: () => {} });
      assert.equal(el.open, false);
      assert.equal(focused, true);
      assert.equal(dispatched.some((e) => e.type === STEP_FLOW_EVENT.CLOSE), true);

      el.open = true;
      el.open = false;
      el.openFlow(createTwoStepPlugin());
      el.attributeChangedCallback('open');
      el.disconnectedCallback();
    } finally {
      if (prevDoc === undefined) delete (globalThis as { document?: unknown }).document;
      else (globalThis as { document?: unknown }).document = prevDoc;
    }
  });

  it('renders empty style-only markup when closed, lifts z-index above NAV_BAR/DEVTOOLS_DOCK, and reconciles history on dismiss', () => {
    const history = createMockHistory();
    const { el, root } = mountComponent(SbcStepFlowModal);
    el.historyPort = history;
    el.plugin = createTwoStepPlugin();

    assert.equal(root.querySelector('.backdrop'), null);
    assert.equal(root.querySelector('.dialog'), null);
    assert.ok(root.innerHTML.includes(':host{display:none;pointer-events:none;'));
    assert.ok(root.innerHTML.includes(':host([open]){display:grid;pointer-events:auto;position:fixed;inset:0;z-index:75;'));

    el.openFlow();
    assert.ok(root.querySelector('.backdrop'));
    assert.ok(root.querySelector('.dialog'));
    assert.equal(history.pushed.length, 1);

    el.close(STEP_FLOW_CLOSE_REASON.CLOSE_BUTTON);
    assert.equal(root.querySelector('.backdrop'), null);
    assert.equal(root.querySelector('.dialog'), null);
    assert.equal(history.pushed.length, 0);
  });

  it('skips hidden <sbc-account-menu> and disconnected elements when capturing/restoring focus', () => {
    let menuFocused = false;
    let bodyFocused = false;
    const closedMenu = { tagName: 'SBC-ACCOUNT-MENU', hasAttribute: () => false, isConnected: true, focus: () => { menuFocused = true; } };
    const prevDoc = (globalThis as { document?: unknown }).document;
    (globalThis as { document?: unknown }).document = {
      activeElement: closedMenu,
      body: { focus: () => { bodyFocused = true; } },
      addEventListener: () => {},
      removeEventListener: () => {},
    };
    try {
      const { el } = mountComponent(SbcStepFlowModal);
      el.historyPort = createMockHistory();
      el.openFlow(createTwoStepPlugin());
      el.close(STEP_FLOW_CLOSE_REASON.BACKDROP);
      assert.equal(menuFocused, false);
      assert.equal(bodyFocused, true);
    } finally {
      if (prevDoc === undefined) delete (globalThis as { document?: unknown }).document;
      else (globalThis as { document?: unknown }).document = prevDoc;
    }
  });
});

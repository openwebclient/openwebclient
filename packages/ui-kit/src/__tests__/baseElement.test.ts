import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { BaseElement, ensureShadowRoot, getComponentMemoryStats, resetComponentMemoryStats } from '../baseElement.ts';
import { setComponentFeatureFlags } from '../killSwitch.ts';

class TestElement extends BaseElement {
  static override killSwitchKey = 'test.feature';
  lastKillState: boolean | null = null;
  cleaned = false;

  protected override onKillSwitchChange(killed: boolean): void {
    this.lastKillState = killed;
  }

  mount(): ShadowRoot | null {
    const root = ensureShadowRoot(this);
    this.registerCleanup(() => { this.cleaned = true; });
    return root;
  }
}

describe('BaseElement & residency counters', () => {
  beforeEach(() => {
    resetComponentMemoryStats();
    setComponentFeatureFlags(null, null);
  });

  it('tracks mount/unmount residency counters idempotently and cleans up on disconnect', () => {
    const el = new TestElement();
    const attrs = new Map<string, string>();
    const shadow = { innerHTML: '<div>hi</div>', querySelectorAll: () => [] };
    Reflect.set(el, 'shadowRoot', shadow);
    Reflect.set(el, 'attachShadow', () => shadow);
    Reflect.set(el, 'getAttribute', (k: string) => attrs.get(k) ?? null);
    Reflect.set(el, 'setAttribute', (k: string, v: string) => attrs.set(k, v));
    Reflect.set(el, 'removeAttribute', (k: string) => attrs.delete(k));

    assert.equal(el.getKillSwitchKey(), 'test.feature');
    el.mount();
    el.markMounted();
    assert.deepEqual(getComponentMemoryStats(), { mountedCount: 1, totalMounts: 1, totalUnmounts: 0 });

    el.disconnectedCallback();
    assert.equal(el.cleaned, true);
    assert.equal(shadow.innerHTML, '');
    assert.deepEqual(getComponentMemoryStats(), { mountedCount: 0, totalMounts: 1, totalUnmounts: 1 });
  });

  it('applies remote kill-switch state and notifies subclass hook', () => {
    const bus: { listener: ((payload: unknown) => void) | null } = { listener: null };
    let enabled = true;
    setComponentFeatureFlags(
      { isEnabled: () => enabled },
      { on: (_ev, fn) => { bus.listener = fn; return () => { bus.listener = null; }; } },
    );

    const el = new TestElement();
    const attrs = new Map<string, string>();
    const events: string[] = [];
    Reflect.set(el, 'getAttribute', (k: string) => attrs.get(k) ?? null);
    Reflect.set(el, 'setAttribute', (k: string, v: string) => attrs.set(k, v));
    Reflect.set(el, 'removeAttribute', (k: string) => attrs.delete(k));
    Reflect.set(el, 'dispatchEvent', (ev: Event) => { events.push(ev.type); return true; });

    el.markMounted();
    assert.equal(el.isKilled(), false);
    enabled = false;
    bus.listener?.({ flagName: 'test.feature' });
    assert.equal(el.isKilled(), true);
    assert.equal(el.lastKillState, true);
    assert.equal(attrs.get('data-killed'), 'true');
    assert.ok(events.includes('sbc-component-killed'));
    el.disconnectedCallback();
  });
});

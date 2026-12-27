import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcButton } from '../SbcButton.ts';
import { mountComponent } from '#test-harness';

describe('SbcButton', () => {
  it('renders escaped label and emits sbc-activate on click', () => {
    const { root, dispatched } = mountComponent(SbcButton, {
      attrs: { label: 'Play <Now>', variant: 'secondary' },
    });
    assert.match(root.innerHTML, /Play &lt;Now&gt;/);
    root.querySelector('button')?.click();
    assert.equal(dispatched[0]?.type, 'sbc-activate');
    assert.equal(dispatched[0]?.detail['variant'], 'secondary');
  });

  it('enters the busy state via attribute with aria-busy, disabled suppression, and preserved label', () => {
    const { el, root, dispatched } = mountComponent(SbcButton, {
      attrs: { label: 'Upload', busy: '' },
    });
    assert.equal(el.busy, true);
    assert.equal(el.getAttribute('aria-busy'), 'true');

    const button = root.querySelector('button');
    assert.ok(button);
    assert.equal(button.getAttribute('aria-busy'), 'true');
    assert.equal(button.getAttribute('data-busy'), 'true');
    assert.equal(button.hasAttribute('disabled'), true);
    const spinner = root.querySelector('.sbc-button-spinner');
    assert.ok(spinner);
    assert.equal(spinner.getAttribute('aria-hidden'), 'true');
    assert.match(root.innerHTML, /class="sbc-button-label">Upload<\/span>/);

    button.click();
    assert.equal(dispatched.length, 0);
  });

  it('reflects the busy property and restores click activation when settled', () => {
    const { el, root, dispatched } = mountComponent(SbcButton, {
      attrs: { label: 'Save', variant: 'primary' },
    });

    el.busy = true;
    assert.equal(el.hasAttribute('busy'), true);
    const busyButton = root.querySelector('button');
    assert.ok(busyButton);
    assert.equal(busyButton.getAttribute('aria-busy'), 'true');
    assert.equal(busyButton.hasAttribute('disabled'), true);
    busyButton.click();
    assert.equal(dispatched.length, 0);

    el.busy = false;
    assert.equal(el.hasAttribute('busy'), false);
    assert.equal(el.busy, false);
    assert.equal(el.getAttribute('aria-busy'), 'false');
    const settledButton = root.querySelector('button');
    assert.ok(settledButton);
    assert.equal(settledButton.getAttribute('aria-busy'), 'false');
    assert.equal(settledButton.hasAttribute('disabled'), false);
    assert.equal(settledButton.hasAttribute('data-busy'), false);
    assert.equal(root.querySelector('.sbc-button-spinner'), null);

    settledButton.click();
    assert.equal(dispatched.length, 1);
    assert.equal(dispatched[0]?.detail['label'], 'Save');
    assert.equal(dispatched[0]?.detail['variant'], 'primary');
  });

  it('updates the busy property when consumers toggle the busy attribute directly', () => {
    const { el, root } = mountComponent(SbcButton, { attrs: { label: 'Probe' } });
    el.setAttribute('busy', '');
    assert.equal(el.busy, true);
    assert.equal(root.querySelector('button')?.getAttribute('aria-busy'), 'true');

    el.removeAttribute('busy');
    assert.equal(el.busy, false);
    assert.equal(el.getAttribute('aria-busy'), 'false');
    assert.equal(root.querySelector('button')?.getAttribute('aria-busy'), 'false');
  });

  it('preserves textContent fallback labels and forwarded aria-label across busy toggles', () => {
    const { el, root, dispatched } = mountComponent(SbcButton, {
      attrs: { 'aria-label': 'Continue to checkout' },
      props: { textContent: 'Continue' },
    });
    assert.equal(el.textContent, 'Continue');

    el.busy = true;
    assert.equal(el.textContent, 'Continue');
    assert.match(root.innerHTML, /class="sbc-button-label">Continue<\/span>/);
    assert.equal(root.querySelector('button')?.getAttribute('aria-label'), 'Continue to checkout');
    root.querySelector('button')?.click();
    assert.equal(dispatched.length, 0);

    el.busy = false;
    assert.equal(el.textContent, 'Continue');
    assert.match(root.innerHTML, /class="sbc-button-label">Continue<\/span>/);
    root.querySelector('button')?.click();
    assert.equal(dispatched.length, 1);
    assert.equal(dispatched[0]?.detail['label'], 'Continue');
  });

  it('keeps non-busy disabled buttons inert and emits no aria-busy spinner state', () => {
    const { el, root, dispatched } = mountComponent(SbcButton, {
      attrs: { label: 'Unavailable', disabled: '' },
    });
    assert.equal(el.busy, false);
    assert.equal(el.getAttribute('aria-busy'), 'false');
    const button = root.querySelector('button');
    assert.ok(button);
    assert.equal(button.getAttribute('aria-busy'), 'false');
    assert.equal(button.hasAttribute('disabled'), true);
    assert.equal(root.querySelector('.sbc-button-spinner'), null);
    button.click();
    assert.equal(dispatched.length, 0);
  });
});

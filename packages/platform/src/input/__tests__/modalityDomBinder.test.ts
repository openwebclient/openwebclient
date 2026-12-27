import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createInputManager } from '#src/input/createInputManager';
import { bindInputModalityDom } from '#src/input/modalityDomBinder';

describe('bindInputModalityDom', () => {
  it('mirrors input modality onto documentElement.dataset and tears down listeners cleanly', () => {
    const eventBus = createEventBus();
    const inputManager = createInputManager({ eventBus, deviceContext: { clientClass: 'smart-tv' } });
    const listeners = new Map<string, (ev: Event) => void>();
    const dataset: Record<string, string | undefined> = {};

    const unbind = bindInputModalityDom({
      inputManager,
      eventBus,
      targetDocument: {
        documentElement: { dataset },
        addEventListener: (type, fn) => { listeners.set(type, fn); },
        removeEventListener: (type) => { listeners.delete(type); },
      },
    });

    assert.equal(dataset['inputModality'], 'spatial');
    listeners.get('pointerdown')?.({} as Event);
    assert.equal(dataset['inputModality'], 'pointer');

    eventBus.emit('input:mode-change', { mode: 'gamepad' });
    assert.equal(dataset['inputModality'], 'gamepad');

    unbind();
    assert.equal(listeners.size, 0);
  });
});

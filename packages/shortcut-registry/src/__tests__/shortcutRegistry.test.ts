import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ShortcutOverlayController,
  ShortcutRegistry,
  type KeyboardEventLike,
} from '../index.ts';

describe('@openwebclient/shortcut-registry', () => {
  it('enforces reject vs replace conflict policies deterministically', () => {
    const rejected: string[] = [];
    const rejectReg = new ShortcutRegistry({
      conflictPolicy: 'reject',
      onAction: (ctx) => rejected.push(ctx.action),
    });
    assert.equal(rejectReg.register({ action: 'play-pause', key: ' ', description: 'Play' }), true);
    assert.equal(rejectReg.register({ action: 'custom-space', key: 'Space', description: 'Override' }), false);
    assert.equal(rejectReg.hasConflict(' '), true);
    assert.equal(rejectReg.getConflicts()[0]?.resolution, 'rejected');

    rejectReg.handleKeyDown({ key: ' ' });
    assert.deepEqual(rejected, ['play-pause']);

    const replaced: string[] = [];
    const replaceReg = new ShortcutRegistry({
      conflictPolicy: 'replace',
      onAction: (ctx) => replaced.push(ctx.action),
    });
    assert.equal(replaceReg.register({ action: 'play-pause', key: ' ', description: 'Play' }), true);
    assert.equal(replaceReg.register({ action: 'custom-space', key: ' ', description: 'Override' }), true);
    assert.equal(replaceReg.getConflicts()[0]?.resolution, 'replaced');

    replaceReg.handleKeyDown({ key: ' ' });
    assert.deepEqual(replaced, ['custom-space']);
  });

  it('guards against Shadow DOM retargeted editable inputs via composedPath()', () => {
    const fired: string[] = [];
    const registry = new ShortcutRegistry({
      includeDefaults: true,
      onAction: (ctx) => fired.push(ctx.action),
    });

    const shadowInput = { tagName: 'INPUT', type: 'text', isContentEditable: false };
    const hostElement = { tagName: 'SBC-SEARCH-BAR', isContentEditable: false };

    // Retargeted event: target is host element, but composedPath()[0] is the inner shadow <input>
    const shadowKeyEvent: KeyboardEventLike = {
      key: 'k',
      target: hostElement,
      composedPath: () => [shadowInput, hostElement],
    };

    assert.equal(registry.handleKeyDown(shadowKeyEvent), false);

    // Contenteditable inside Shadow DOM is also ignored
    const ceEvent: KeyboardEventLike = {
      key: 'm',
      target: hostElement,
      composedPath: () => [{ tagName: 'DIV', getAttribute: (n: string) => (n === 'contenteditable' ? '' : null) }],
    };
    assert.equal(registry.handleKeyDown(ceEvent), false);

    // Checkbox input does not swallow shortcuts
    const checkboxEvent: KeyboardEventLike = {
      key: 'm',
      composedPath: () => [{ tagName: 'INPUT', type: 'checkbox' }],
    };
    assert.equal(registry.handleKeyDown(checkboxEvent), true);
    assert.deepEqual(fired, ['mute']);
  });

  it('opens and closes ShortcutOverlayController with reduced-motion and Escape', () => {
    const attrs = new Map<string, string>();
    const container = {
      innerHTML: '',
      hidden: true,
      setAttribute: (k: string, v: string) => { attrs.set(k, v); },
      getAttribute: (k: string) => attrs.get(k) ?? null,
    };

    const overlay = new ShortcutOverlayController({
      container,
      bindings: [{ action: 'play-pause', key: ' ', description: 'Play / Pause', group: 'Playback' }],
      matchMedia: () => ({ matches: true }),
    });

    assert.equal(overlay.open(), true);
    assert.equal(overlay.isOpen(), true);
    assert.equal(container.hidden, false);
    assert.ok(container.innerHTML.includes('Play / Pause'));
    assert.equal(attrs.get('data-reduced-motion'), 'true');
    assert.equal(overlay.close(), true);
    assert.equal(container.hidden, true);
    overlay.destroy();
  });
});

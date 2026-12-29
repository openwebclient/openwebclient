import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_PLAYER_SHORTCUTS,
  ShortcutOverlayController,
  ShortcutRegistry,
  groupShortcutsByCategory,
  prefersReducedMotion,
  type ShortcutTargetLike,
} from '../index.ts';
import type { KeyboardEventLike } from '@openwebclient/ui-kit/dom-utils';
import { asDomDouble, MockElement, type MockEvent } from '#test-harness';

function makeKeyEvent(
  key: string,
  extra: Partial<KeyboardEventLike> & { composedPath?: () => ReadonlyArray<unknown> } = {},
): KeyboardEventLike & { prevented: boolean; stopped: boolean } {
  const ev = {
    key,
    shiftKey: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    defaultPrevented: false,
    prevented: false,
    stopped: false,
    ...extra,
    preventDefault() {
      ev.prevented = true;
    },
    stopPropagation() {
      ev.stopped = true;
    },
  };
  return ev;
}

describe('ShortcutRegistry', () => {
  it('registers all canonical player bindings and dispatches every core action', () => {
    const triggered: string[] = [];
    const registry = new ShortcutRegistry({
      includeDefaults: true,
      onAction: (ctx) => triggered.push(`${ctx.action}:${ctx.combo}`),
    });

    const inputs: Array<KeyboardEventLike> = [
      makeKeyEvent(' '),
      makeKeyEvent('k'),
      makeKeyEvent('ArrowLeft'),
      makeKeyEvent('j'),
      makeKeyEvent('ArrowRight'),
      makeKeyEvent('l'),
      makeKeyEvent('m'),
      makeKeyEvent('ArrowUp'),
      makeKeyEvent('ArrowDown'),
      makeKeyEvent('c'),
      makeKeyEvent('<', { shiftKey: true }),
      makeKeyEvent('>', { shiftKey: true }),
      makeKeyEvent('['),
      makeKeyEvent(']'),
      makeKeyEvent('t'),
      makeKeyEvent('p'),
      makeKeyEvent('f'),
      makeKeyEvent('s'),
      makeKeyEvent('?', { shiftKey: true }),
    ];

    for (const ev of inputs) assert.equal(registry.handleKeyDown(ev), true);

    assert.deepEqual(triggered, [
      'play-pause:space',
      'play-pause:k',
      'seek-back:ArrowLeft',
      'seek-back:j',
      'seek-forward:ArrowRight',
      'seek-forward:l',
      'mute:m',
      'volume-up:ArrowUp',
      'volume-down:ArrowDown',
      'captions:c',
      'speed-down:<',
      'speed-up:>',
      'speed-down:[',
      'speed-up:]',
      'theater:t',
      'pip:p',
      'fullscreen:f',
      'skip:s',
      'shortcut-help:?',
    ]);
    assert.equal(registry.hasConflict(), false);
    registry.destroy();
  });

  it('rejects or replaces duplicate combos with deterministic conflict diagnostics', () => {
    const regReject = new ShortcutRegistry();
    assert.equal(regReject.register({ action: 'play-pause', key: 'Space', description: 'Play / Pause' }), true);
    assert.equal(regReject.register({ action: 'custom', key: ' ', description: 'Conflict' }), false);
    assert.equal(regReject.hasConflict(), true);
    assert.equal(regReject.hasConflict(' '), true);
    assert.equal(regReject.hasConflict('k'), false);
    assert.deepEqual(regReject.getConflicts(), [
      {
        combo: 'space',
        key: ' ',
        modifiers: { ctrl: false, meta: false, alt: false, shift: false },
        existingAction: 'play-pause',
        incomingAction: 'custom',
        resolution: 'rejected',
      },
    ]);

    // Different modifiers do not conflict.
    assert.equal(regReject.register({ action: 'alt-play', key: 'k', description: 'Plain K' }), true);
    assert.equal(regReject.register({ action: 'shift-k', key: 'k', modifiers: { shift: true }, description: 'Shift+K' }), true);
    assert.equal(regReject.hasConflict('k'), false);

    // Replace policy replaces binding and records replacement diagnostic.
    const regReplace = new ShortcutRegistry({ conflictPolicy: 'replace' });
    regReplace.register({ action: 'first', key: 't', description: 'First' });
    assert.equal(regReplace.register({ action: 'theater', key: 't', description: 'Theater' }), true);
    assert.equal(regReplace.getConflicts()[0]?.resolution, 'replaced');
    assert.equal(regReplace.getConflicts()[0]?.existingAction, 'first');
    assert.equal(regReplace.getConflicts()[0]?.incomingAction, 'theater');

    assert.equal(regReplace.unregister('t'), true);
    assert.equal(regReplace.hasBinding('t'), false);
  });

  it('ignores editable targets, native selects/range arrows, modifier combos, and LRUD arrows', () => {
    const calls: string[] = [];
    const registry = new ShortcutRegistry({
      includeDefaults: true,
      onAction: (ctx) => calls.push(ctx.action),
    });

    const inputEl = new MockElement('input', { type: 'text' });
    const textareaEl = new MockElement('textarea');
    const selectEl = new MockElement('select');
    const ceEl = new MockElement('div', { contenteditable: 'true' });
    const rangeEl = new MockElement('input', { type: 'range' });

    for (const origin of [inputEl, textareaEl, selectEl, ceEl]) {
      const ev = makeKeyEvent('k', { composedPath: () => [origin] });
      assert.equal(registry.handleKeyDown(ev), false);
      assert.equal(ev.prevented, false);
    }

    // Native range slider keeps ArrowUp/ArrowDown/ArrowLeft/ArrowRight native, while 'm' still works.
    assert.equal(registry.handleKeyDown(makeKeyEvent('ArrowUp', { composedPath: () => [rangeEl] })), false);
    assert.equal(registry.handleKeyDown(makeKeyEvent('ArrowLeft', { composedPath: () => [rangeEl] })), false);
    assert.equal(registry.handleKeyDown(makeKeyEvent('m', { composedPath: () => [rangeEl] })), true);

    // Meta/ctrl/alt combos are ignored.
    assert.equal(registry.handleKeyDown(makeKeyEvent('k', { ctrlKey: true })), false);
    assert.equal(registry.handleKeyDown(makeKeyEvent('k', { metaKey: true })), false);
    assert.equal(registry.handleKeyDown(makeKeyEvent('k', { altKey: true })), false);

    // LRUD mode preserves arrow keys for spatial navigation while keeping non-arrow keys active.
    registry.setLrudMode(true);
    assert.equal(registry.isLrudMode(), true);
    assert.equal(registry.handleKeyDown(makeKeyEvent('ArrowRight')), false);
    assert.equal(registry.handleKeyDown(makeKeyEvent('ArrowDown')), false);
    assert.equal(registry.handleKeyDown(makeKeyEvent('t')), true);

    assert.deepEqual(calls, ['mute', 'theater']);
    registry.destroy();
  });

  it('attaches to targets and guarantees zero leaked listeners on destroy()', () => {
    const stage = new MockElement('div');
    const hits: string[] = [];
    const registry = new ShortcutRegistry({
      includeDefaults: true,
      onAction: (ctx) => hits.push(ctx.action),
    });

    registry.attach(asDomDouble(stage));
    assert.equal(stage.listeners.get('keydown')?.length, 1);

    const keyEv: MockEvent = { type: 'keydown', key: 'f' };
    stage.dispatchEvent(keyEv);
    assert.deepEqual(hits, ['fullscreen']);

    registry.destroy();
    assert.equal(stage.listeners.get('keydown')?.length ?? 0, 0);
    stage.dispatchEvent({ type: 'keydown', key: 't' });
    assert.deepEqual(hits, ['fullscreen']);
    assert.equal(registry.register({ action: 'x', key: 'x', description: 'X' }), false);
  });
});

describe('ShortcutOverlayController', () => {
  it('renders grouped accessible dialog markup, respects prefers-reduced-motion, closes on Escape, and cleans up', () => {
    const container = new MockElement('div');
    const escapeTarget = new MockElement('div');
    const closeBtn = new MockElement('button', { 'data-cmd': 'close-shortcuts' });
    let capturedHtml = '';
    const wrappedContainer = {
      get innerHTML() { return capturedHtml; },
      set innerHTML(val: string) { capturedHtml = val; },
      hidden: true,
      setAttribute(name: string, value: string) { container.setAttribute(name, value); },
      getAttribute(name: string) { return container.getAttribute(name); },
      querySelector(sel: string) { return sel === '[data-cmd="close-shortcuts"]' ? asDomDouble<ShortcutTargetLike>(closeBtn) : null; },
    };

    let reduced = true;
    const toggleLog: boolean[] = [];
    const overlay = new ShortcutOverlayController({
      container: wrappedContainer,
      escapeTarget: asDomDouble(escapeTarget),
      bindings: DEFAULT_PLAYER_SHORTCUTS,
      matchMedia: () => ({ matches: reduced }),
      onToggle: (open) => toggleLog.push(open),
    });

    assert.equal(overlay.isOpen(), false);
    assert.equal(container.getAttribute('role'), 'dialog');
    assert.equal(container.getAttribute('aria-label'), 'Keyboard Shortcuts');
    assert.equal(container.getAttribute('aria-hidden'), 'true');
    assert.equal(container.getAttribute('data-reduced-motion'), 'true');

    // Escape does nothing when closed.
    escapeTarget.dispatchEvent({ type: 'keydown', key: 'Escape' });
    assert.deepEqual(toggleLog, []);

    assert.equal(overlay.open(), true);
    assert.equal(overlay.isOpen(), true);
    assert.equal(wrappedContainer.hidden, false);
    assert.equal(container.getAttribute('data-open'), 'true');
    assert.ok(capturedHtml.includes('role="dialog"'));
    assert.ok(capturedHtml.includes('aria-label="Keyboard Shortcuts"'));
    assert.ok(capturedHtml.includes('data-reduced-motion="true"'));
    assert.ok(capturedHtml.includes('Playback'));
    assert.ok(capturedHtml.includes('Display'));

    // Escape closes when open.
    escapeTarget.dispatchEvent({ type: 'keydown', key: 'Escape' });
    assert.equal(overlay.isOpen(), false);
    assert.equal(wrappedContainer.hidden, true);
    assert.equal(container.getAttribute('aria-hidden'), 'true');

    // Toggle re-opens with updated reduced-motion preference, close button closes it.
    reduced = false;
    assert.equal(prefersReducedMotion(() => ({ matches: false })), false);
    assert.equal(overlay.toggle(), true);
    assert.equal(container.getAttribute('data-reduced-motion'), 'false');
    closeBtn.click();
    assert.equal(overlay.isOpen(), false);

    // Group helper merges dual bindings onto one row.
    const groups = groupShortcutsByCategory(DEFAULT_PLAYER_SHORTCUTS);
    const playRow = groups.find((g) => g.group === 'Playback')?.rows.find((r) => r.action === 'play-pause');
    assert.deepEqual(playRow?.keys, ['Space', 'K']);

    overlay.destroy();
    assert.equal(escapeTarget.listeners.get('keydown')?.length ?? 0, 0);
    assert.equal(closeBtn.listeners.get('click')?.length ?? 0, 0);
    assert.equal(overlay.open(), false);
  });
});

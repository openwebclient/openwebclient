# `@openwebclient/shortcut-registry`

![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)
![Side Effects](https://img.shields.io/badge/sideEffects-false-success)

Zero-dependency, Shadow-DOM-aware keyboard shortcut registry with deterministic conflict policy (`reject` | `replace`), LRUD arrow preservation, and an accessible help overlay controller.

## Why?

Web apps and Custom Element players routinely leak keyboard shortcuts into `<input>`, `<textarea>`, or `contenteditable` fields inside Shadow DOM—where `event.target` is retargeted to the shadow host—or silently overwrite conflicting keybindings. `@openwebclient/shortcut-registry` inspects `event.composedPath()` and tracks every collision explicitly.

## Install

```bash
npm install @openwebclient/shortcut-registry
```

## Shadow-DOM & Conflict-Policy Example

```ts
import { ShortcutRegistry } from '@openwebclient/shortcut-registry';

const shortcuts = new ShortcutRegistry({
  conflictPolicy: 'reject', // or 'replace'
  includeDefaults: true,
  onAction: ({ action }) => {
    console.log('Triggered:', action);
  },
});

const detach = shortcuts.attach(document);

// Duplicate bindings are recorded instead of silently failing
shortcuts.register({ action: 'custom-play', key: ' ', description: 'Custom play' });
console.log(shortcuts.getConflicts());
// [{ combo: 'space', existingAction: 'play-pause', incomingAction: 'custom-play', resolution: 'rejected', ... }]

// Clean teardown
detach();
shortcuts.destroy();
```

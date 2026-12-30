# `@openwebclient/spatial-nav`

![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)
![Side Effects](https://img.shields.io/badge/sideEffects-false-success)

Framework-agnostic, strictly typed 2D directional focus navigation (LRUD), multi-zone focus restoration, Shadow DOM traversal, and unified pointer / keyboard / TV-remote / gamepad input modality coordination.

## Comparison

| Feature | `@openwebclient/spatial-nav` | `@noriginmedia/norigin-spatial-navigation` | BBC `lrud` |
|---|---|---|---|
| Framework dependencies | **0 (Plain TypeScript / ESM)** | React required | 0 (JS) |
| Strict TypeScript types | **Yes (zero `any`)** | Partial | Untyped JS |
| Open Shadow DOM traversal | **Yes (`shadowRoot` + deep `activeElement`)** | No | No |
| Gamepad + analog stick LRUD | **Yes (multi-controller + deadzone + repeat)** | No | No |
| Modality switching (`pointer` / `spatial` / `gamepad`) | **Yes (`bindInputModalityDom`)** | No | No |
| Per-route / multi-zone focus restoration | **Yes (`saveFocusState` / `restoreFocusState`)** | Partial | Manual |

## Install

```bash
npm install @openwebclient/spatial-nav
```

## Quick Start

```ts
import {
  bindInputModalityDom,
  createInputManager,
  createSpatialDomNavigator,
} from '@openwebclient/spatial-nav';

const navigator = createSpatialDomNavigator({ rootContainer: document.body });
const input = createInputManager({ initialMode: 'spatial' });

const unbind = bindInputModalityDom({ inputManager: input });

window.addEventListener('keydown', (event) => {
  const dispatched = input.handleKeyEvent(event);
  if (dispatched && ['up', 'down', 'left', 'right'].includes(dispatched.action)) {
    navigator.move(dispatched.action);
  }
});

// Clean teardown
unbind();
```

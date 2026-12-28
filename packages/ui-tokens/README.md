# @openwebclient/ui-tokens

Wave-0 zero-backend design tokens, Shadow DOM constructable stylesheet adopter, GPU-composited motion primitives, layered surface/fluid-type tokens, Midnight/Solar/Golden/Obsidian theme presets, light/dark polarity controller, and shared component primitive CSS.

- **Dependencies:** none (`Wave 0`)
- **Subpaths:** `./tokens`, `./motion`, `./surfaces`, `./styles`, `./adopt`, `./theme`

## Usage

Import design tokens, motion primitives, layered surfaces, constructable stylesheet helpers, or theme presets directly from `@openwebclient/ui-tokens`:

```ts
import { adoptSharedStyles, applyTheme, SBC_DESIGN_TOKENS } from '@openwebclient/ui-tokens';
import { SBC_MOTION_CSS, applyMotionMode, startBoundedViewTransition } from '@openwebclient/ui-tokens/motion';
import { SBC_SURFACE_TOKENS, SBC_SURFACES_CSS } from '@openwebclient/ui-tokens/surfaces';
```

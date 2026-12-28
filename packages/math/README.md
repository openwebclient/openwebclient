# @openwebclient/math

Zero-dependency Wave-0 deterministic math primitives for OpenClient runtime, spatial navigation, virtualized rails, and telemetry/experimentation.

- **Dependencies:** none (`Wave 0`)
- **Subpaths:** `./scalar`, `./geometry`, `./scroll`, `./stats`

## Usage

Import tree-shakeable subpaths directly or from the root barrel:

```ts
import { clamp, lerp, remap } from '@openwebclient/math/scalar';
import { directionalDistance, rectsOverlap } from '@openwebclient/math/geometry';
import { computeVirtualWindowRange, computeScrollSnapOffset } from '@openwebclient/math/scroll';
import { ewma, percentile, sampleBeta, ucb1Score } from '@openwebclient/math/stats';
```

## Contracts

| Subpath | Exports | Notes |
| :--- | :--- | :--- |
| `./scalar` | `clamp`, `lerp`, `inverseLerp`, `remap`, `snap` | Safe on inverted `[min, max]` bounds, zero-span ranges, and non-finite inputs. |
| `./geometry` | `rectCenter`, `rectsOverlap`, `rectIntersectionArea`, `directionalDistance`, `findNearestRectCandidate` | 2D `Point2D` / `Rect2D` primitives and orthogonal-weighted directional focus scoring. |
| `./scroll` | `computeVirtualWindowRange`, `computeScrollSnapOffset`, `easeOutCubic`, `easeInOutCubic`, `interpolateScrollOffset` | Bounded virtualized rail windowing with overscan and scroll snap/easing helpers. |
| `./stats` | `ewma`, `quantile`, `percentile`, `sampleNormal`, `sampleGamma`, `sampleBeta`, `ucb1Score`, `selectUcb1Index` | EWMA smoothing, linear quantiles, Box-Muller Normal, Marsaglia-Tsang Gamma/Beta, and UCB1 bandit scoring. |

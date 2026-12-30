import { APP_ROUTE_MANIFEST } from '../routing/manifest.ts';
import { SHARED_ROUTE_COPY } from '../routing/routeCopy.ts';
import type { AppViewId, RouteLayoutVariant } from '../routing/types.ts';
import { applyRoutePanelVisibility } from '../shell/routePanelVisibility.ts';

/** Canonical 39-route view identifiers shared across OpenClient SPAs. */
export type SharedRouteId = AppViewId;

/** Metadata describing a shared route header and layout variant. */
export interface SharedRouteMetadata {
  readonly id: SharedRouteId;
  readonly title: string;
  readonly subtitle: string;
  readonly layoutVariant: RouteLayoutVariant;
}

/** Minimal panel element contract for route visibility toggling. */
export interface RoutePanelElementLike {
  readonly dataset: Record<string, string | undefined>;
  hidden: boolean;
  classList: { toggle(token: string, force?: boolean): boolean };
}

/** Minimal text container contract for route header copy syncing. */
export interface RouteTextElementLike {
  textContent: string | null;
}

const isSharedRouteMetadataMap = (
  map: Record<string, SharedRouteMetadata>,
): map is Record<SharedRouteId, SharedRouteMetadata> =>
  Object.values(APP_ROUTE_MANIFEST).every((d) => d.id in map);

const buildMetadataMap = (): Readonly<Record<SharedRouteId, SharedRouteMetadata>> => {
  const map: Record<string, SharedRouteMetadata> = {};
  for (const desc of Object.values(APP_ROUTE_MANIFEST)) {
    const copy = SHARED_ROUTE_COPY[desc.id];
    map[desc.id] = Object.freeze({ id: desc.id, title: copy.title, subtitle: copy.subtitle, layoutVariant: desc.layoutVariant });
  }
  if (!isSharedRouteMetadataMap(map)) throw new Error();
  return Object.freeze(map);
};

/** Canonical route metadata for all 39 shared OpenClient SPA views. */
export const SHARED_ROUTE_METADATA: Readonly<Record<SharedRouteId, SharedRouteMetadata>> = /*#__PURE__*/ buildMetadataMap();

/** Type guard checking whether a string is a canonical `SharedRouteId`. */
export const isSharedRouteId = (value: string): value is SharedRouteId =>
  Object.prototype.hasOwnProperty.call(SHARED_ROUTE_METADATA, value);

/** Synchronizes `data-active-view` on `<main>` and toggles `.active` / `hidden` across route panels. */
export const syncRouteViewLayout = (
  mainEl: { setAttribute(name: string, value: string): void } | null | undefined,
  routeId: SharedRouteId,
  panels?: ReadonlyArray<RoutePanelElementLike>,
): SharedRouteMetadata => {
  applyRoutePanelVisibility(mainEl, routeId, panels);
  return SHARED_ROUTE_METADATA[routeId];
};

/** Synchronizes route header title and subtitle text elements from `SHARED_ROUTE_METADATA` or overrides. */
export const syncRouteHeaderCopy = (
  headingEl: RouteTextElementLike | null | undefined,
  subtitleEl: RouteTextElementLike | null | undefined,
  routeId: SharedRouteId,
  overrides?: { readonly title?: string; readonly subtitle?: string },
): void => {
  const meta = SHARED_ROUTE_METADATA[routeId];
  if (headingEl) headingEl.textContent = overrides?.title ?? meta.title;
  if (subtitleEl) subtitleEl.textContent = overrides?.subtitle ?? meta.subtitle;
};

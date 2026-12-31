import { createLazyComponentRegistry, type ComponentGroupLoader, type LazyComponentRegistry } from '@openwebclient/ui-kit/lazy-registry';
import { ALL_ROUTE_SLICES } from '../routing/slices.ts';
import type { ComponentGroupId } from '../routing/types.ts';

const DEFAULT_VIEW_GROUPS: Readonly<Record<string, readonly ComponentGroupId[]>> = Object.freeze(
  Object.fromEntries(ALL_ROUTE_SLICES.map((slice) => [slice.id, slice.componentGroups])),
);

/** Component group loader map accepted by `createStandardComponentRegistry`. */
export type StandardComponentGroupLoaders = Readonly<Record<ComponentGroupId, ComponentGroupLoader>>;

/** Options for `createStandardComponentRegistry`. */
export interface StandardComponentRegistryOptions {
  readonly loaders: StandardComponentGroupLoaders;
  readonly tagGroupMap: Readonly<Record<string, ComponentGroupId>>;
  readonly viewGroups?: Readonly<Record<string, readonly ComponentGroupId[]>>;
  readonly defaultViewGroups?: readonly ComponentGroupId[];
}

/**
 * Creates a lazy Web Component registry backed by `ALL_ROUTE_SLICES` component groups.
 */
export const createStandardComponentRegistry = (
  options: StandardComponentRegistryOptions,
): LazyComponentRegistry<ComponentGroupId> =>
  createLazyComponentRegistry<ComponentGroupId>({
    loaders: options.loaders,
    viewGroups: options.viewGroups ?? DEFAULT_VIEW_GROUPS,
    tagGroupMap: options.tagGroupMap,
    defaultViewGroups: options.defaultViewGroups ?? ['shell'],
  });

import { createLazyComponentRegistry, type ComponentGroupLoader, type LazyComponentRegistry } from '@openwebclient/ui-kit/lazy-registry';
import { VIEW_COMPONENT_GROUPS } from '../routing/manifest.ts';
import type { ComponentGroupId } from '../routing/types.ts';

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
 * Creates a lazy Web Component registry backed by `VIEW_COMPONENT_GROUPS`
 * derived mechanically from `APP_ROUTE_MANIFEST`.
 */
export const createStandardComponentRegistry = (
  options: StandardComponentRegistryOptions,
): LazyComponentRegistry<ComponentGroupId> =>
  createLazyComponentRegistry<ComponentGroupId>({
    loaders: options.loaders,
    viewGroups: options.viewGroups ?? VIEW_COMPONENT_GROUPS,
    tagGroupMap: options.tagGroupMap,
    defaultViewGroups: options.defaultViewGroups ?? ['shell'],
  });

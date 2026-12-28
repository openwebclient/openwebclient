import { createLazyComponentRegistry } from '@openwebclient/ui-kit/lazy-registry';
import { COMPONENT_GROUP_LOADERS } from './lazyGroupLoaders.ts';
import {
  COMPONENT_GROUP_MAP,
  COMPONENT_VIEW_GROUPS,
  type ComponentGroupId,
} from './lazyRegistryMaps.ts';

export { COMPONENT_GROUP_MAP, COMPONENT_VIEW_GROUPS, type ComponentGroupId };

const workbenchLazyRegistry = createLazyComponentRegistry<ComponentGroupId>({
  loaders: COMPONENT_GROUP_LOADERS,
  viewGroups: COMPONENT_VIEW_GROUPS,
  tagGroupMap: COMPONENT_GROUP_MAP,
  defaultViewGroups: ['shell'],
});

export const registerComponentGroup = workbenchLazyRegistry.registerComponentGroup;
export const ensureComponentsForTags = workbenchLazyRegistry.ensureComponentsForTags;
export const ensureComponentsForView = workbenchLazyRegistry.ensureComponentsForView;
export const areComponentsLoadedForView = workbenchLazyRegistry.areComponentsLoadedForView;
export const getLoadedComponentGroups = workbenchLazyRegistry.getLoadedComponentGroups;

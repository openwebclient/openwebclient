import { COMPONENT_GROUP_LOADERS } from './lazyGroupLoaders.ts';
import {
  COMPONENT_GROUP_MAP,
  COMPONENT_VIEW_GROUPS,
  type ComponentGroupId,
} from './lazyRegistryMaps.ts';
import type { CustomElementsRegistryLike } from './registry.ts';

export { COMPONENT_GROUP_MAP, COMPONENT_VIEW_GROUPS, type ComponentGroupId };

const inFlightByRegistry = new WeakMap<CustomElementsRegistryLike, Map<ComponentGroupId, Promise<string[]>>>();
const loadedGroupsByRegistry = new WeakMap<CustomElementsRegistryLike, Set<ComponentGroupId>>();

function defaultRegistry(): CustomElementsRegistryLike | null {
  return typeof customElements !== 'undefined' ? customElements : null;
}

/** Lazy-loads and idempotently defines all Custom Elements belonging to `group` using dynamic `import()`. */
export async function registerComponentGroup(
  group: ComponentGroupId,
  registry: CustomElementsRegistryLike | null = defaultRegistry(),
): Promise<string[]> {
  if (!registry || typeof registry.define !== 'function') return [];

  let inFlight = inFlightByRegistry.get(registry);
  if (!inFlight) { inFlight = new Map(); inFlightByRegistry.set(registry, inFlight); }

  const existing = inFlight.get(group);
  if (existing) return existing;

  const task = (async (): Promise<string[]> => {
    const entries = await COMPONENT_GROUP_LOADERS[group]();
    const defined: string[] = [];

    for (const [tag, ctor] of entries) {
      if (!registry.get(tag)) { registry.define(tag, ctor); defined.push(tag); }
    }

    let loaded = loadedGroupsByRegistry.get(registry);
    if (!loaded) { loaded = new Set(); loadedGroupsByRegistry.set(registry, loaded); }
    loaded.add(group);
    return defined;
  })().catch((err: unknown) => {
    inFlight.delete(group);
    throw err;
  });

  inFlight.set(group, task);
  return task;
}

/** Ensures every known tag group in `tags` is registered on `registry`. */
export async function ensureComponentsForTags(
  tags: ReadonlyArray<string>,
  registry: CustomElementsRegistryLike | null = defaultRegistry(),
): Promise<string[]> {
  const groups = new Set<ComponentGroupId>();
  for (const tag of tags) {
    const group = COMPONENT_GROUP_MAP[tag];
    if (group) groups.add(group);
  }
  const results = await Promise.all([...groups].map((g) => registerComponentGroup(g, registry)));
  return results.flat();
}

/** Ensures the minimal domain component groups required for `view` are registered on `registry`. */
export async function ensureComponentsForView(
  view: string,
  registry: CustomElementsRegistryLike | null = defaultRegistry(),
): Promise<string[]> {
  const groups = COMPONENT_VIEW_GROUPS[view] ?? ['shell'];
  const results = await Promise.all(groups.map((g) => registerComponentGroup(g, registry)));
  return results.flat();
}

/** Returns `true` when every component group needed for `view` is already defined in `registry`. */
export function areComponentsLoadedForView(
  view: string,
  registry: CustomElementsRegistryLike | null = defaultRegistry(),
): boolean {
  if (!registry) return true;
  const loaded = loadedGroupsByRegistry.get(registry);
  if (!loaded) return false;
  const groups = COMPONENT_VIEW_GROUPS[view] ?? ['shell'];
  return groups.every((g) => loaded.has(g));
}

/** Returns the set of component domain groups already loaded into `registry`. */
export function getLoadedComponentGroups(
  registry: CustomElementsRegistryLike | null = defaultRegistry(),
): readonly ComponentGroupId[] {
  if (!registry) return [];
  return [...(loadedGroupsByRegistry.get(registry) ?? [])];
}

/** Minimal `CustomElementRegistry` subset supporting SSR-safe registration and tests. */
export interface CustomElementsRegistryLike {
  get(name: string): CustomElementConstructor | undefined;
  define(name: string, constructor: CustomElementConstructor): void;
}

/** Key/constructor pair returned asynchronously for one lazy component domain group. */
export type ComponentGroupEntry = readonly [tag: string, ctor: CustomElementConstructor];

/** Async loader factory returning component definitions for one domain group. */
export type ComponentGroupLoader = () => Promise<readonly ComponentGroupEntry[]>;

/** Configuration defining domain group loaders, tag lookup, and view-to-group mappings. */
export interface LazyComponentRegistryConfig<TGroup extends string> {
  readonly loaders: Readonly<Record<TGroup, ComponentGroupLoader>>;
  readonly viewGroups: Readonly<Record<string, readonly TGroup[]>>;
  readonly tagGroupMap: Readonly<Record<string, TGroup>>;
  readonly defaultViewGroups?: readonly TGroup[];
}

/** Generic idempotent on-demand Custom Element loader shared across workbench and composer apps. */
export interface LazyComponentRegistry<TGroup extends string> {
  registerComponentGroup(group: TGroup, registry?: CustomElementsRegistryLike | null): Promise<string[]>;
  ensureComponentsForTags(tags: ReadonlyArray<string>, registry?: CustomElementsRegistryLike | null): Promise<string[]>;
  ensureComponentsForView(view: string, registry?: CustomElementsRegistryLike | null): Promise<string[]>;
  areComponentsLoadedForView(view: string, registry?: CustomElementsRegistryLike | null): boolean;
  getLoadedComponentGroups(registry?: CustomElementsRegistryLike | null): readonly TGroup[];
}

const defaultElementsRegistry = (): CustomElementsRegistryLike | null => {
  return typeof customElements !== 'undefined' ? customElements : null;
};

/** Creates a WeakMap-deduplicated lazy Custom Element registry parameterized by group loaders and views. */
export const createLazyComponentRegistry = <TGroup extends string>(
  config: LazyComponentRegistryConfig<TGroup>,
): LazyComponentRegistry<TGroup> => {
  const inFlightByRegistry = new WeakMap<CustomElementsRegistryLike, Map<TGroup, Promise<string[]>>>();
  const loadedGroupsByRegistry = new WeakMap<CustomElementsRegistryLike, Set<TGroup>>();
  const fallbackGroups = config.defaultViewGroups ?? [];

  const registerComponentGroup = async (
    group: TGroup,
    registry: CustomElementsRegistryLike | null = defaultElementsRegistry(),
  ): Promise<string[]> => {
    if (!registry || typeof registry.define !== 'function') return [];

    let inFlight = inFlightByRegistry.get(registry);
    if (!inFlight) { inFlight = new Map(); inFlightByRegistry.set(registry, inFlight); }

    const existing = inFlight.get(group);
    if (existing) return existing;

    const loader = config.loaders[group];
    const task = (async (): Promise<string[]> => {
      const entries = await loader();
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
  };

  const ensureComponentsForTags = async (
    tags: ReadonlyArray<string>,
    registry: CustomElementsRegistryLike | null = defaultElementsRegistry(),
  ): Promise<string[]> => {
    const groups = new Set<TGroup>();
    for (const tag of tags) {
      const group = config.tagGroupMap[tag];
      if (group) groups.add(group);
    }
    const results = await Promise.all([...groups].map((g) => registerComponentGroup(g, registry)));
    return results.flat();
  };

  const ensureComponentsForView = async (
    view: string,
    registry: CustomElementsRegistryLike | null = defaultElementsRegistry(),
  ): Promise<string[]> => {
    const groups = config.viewGroups[view] ?? fallbackGroups;
    const results = await Promise.all(groups.map((g) => registerComponentGroup(g, registry)));
    return results.flat();
  };

  const areComponentsLoadedForView = (
    view: string,
    registry: CustomElementsRegistryLike | null = defaultElementsRegistry(),
  ): boolean => {
    if (!registry) return true;
    const loaded = loadedGroupsByRegistry.get(registry);
    if (!loaded) return false;
    const groups = config.viewGroups[view] ?? fallbackGroups;
    return groups.every((g) => loaded.has(g));
  };

  const getLoadedComponentGroups = (
    registry: CustomElementsRegistryLike | null = defaultElementsRegistry(),
  ): readonly TGroup[] => {
    if (!registry) return [];
    return [...(loadedGroupsByRegistry.get(registry) ?? [])];
  };

  return Object.freeze({
    registerComponentGroup,
    ensureComponentsForTags,
    ensureComponentsForView,
    areComponentsLoadedForView,
    getLoadedComponentGroups,
  });
};

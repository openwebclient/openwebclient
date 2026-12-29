/** Minimal `<sbc-hero>` surface contract for headless view composition. */
export interface SharedHeroElementLike {
  autoplayPreview?: boolean;
  previewGate?: object | null;
  inWatchlist?: boolean;
  item?: object | null | undefined;
  setAttribute(name: string, value: string): void;
}

/** Minimal `<sbc-carousel>` surface contract for headless home rail rendering. */
export interface SharedCarouselElementLike {
  titleText?: string;
  items?: ReadonlyArray<Record<string, unknown>>;
  setAttribute?(name: string, value: string): void;
}

/** Minimal rail descriptor consumed by `renderSharedHomeRails`. */
export interface SharedHomeRailDescriptor {
  readonly title: string;
  readonly items: ReadonlyArray<Record<string, unknown>>;
}

/** Options for configuring `<sbc-hero>` in `renderSharedHomeHero`. */
export interface SharedHomeHeroOptions {
  readonly item: object | undefined;
  readonly inWatchlist: boolean;
  readonly allowAutoplayPreview: boolean;
  readonly previewGate?: object | null;
  readonly fullBleed?: boolean;
}

/** Configures a full-bleed `<sbc-hero>` element with gated ambient preview and watchlist state. */
export const renderSharedHomeHero = (
  heroEl: SharedHeroElementLike | null | undefined,
  options: SharedHomeHeroOptions,
): void => {
  if (!heroEl) return;

  if (options.fullBleed !== false) heroEl.setAttribute('full-bleed', '');
  heroEl.setAttribute('data-preview-gated', options.allowAutoplayPreview ? 'enabled' : 'suppressed');
  heroEl.autoplayPreview = options.allowAutoplayPreview;

  if (options.previewGate) heroEl.previewGate = options.previewGate;
  heroEl.inWatchlist = options.inWatchlist;
  heroEl.item = options.item;
};

/** Populates an ordered list of `<sbc-carousel>` elements inside `container` from home rail descriptors. */
export const renderSharedHomeRails = <T extends SharedCarouselElementLike>(
  container: { appendChild(node: T): unknown; innerHTML?: string } | null | undefined,
  rails: ReadonlyArray<SharedHomeRailDescriptor>,
  createCarousel: () => T,
): T[] => {
  if (!container) return [];
  if (typeof container.innerHTML === 'string') container.innerHTML = '';

  const mounted: T[] = [];
  for (const rail of rails) {
    const el = createCarousel();

    el.titleText = rail.title;
    el.setAttribute?.('title', rail.title);
    el.items = [...rail.items];

    container.appendChild(el);
    mounted.push(el);
  }
  return mounted;
};

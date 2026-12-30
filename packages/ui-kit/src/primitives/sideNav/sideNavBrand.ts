import { escapeHtml } from '#domUtils';
import type { ThemeBrand } from '@openwebclient/ui-tokens/theme';

/** Consumer-configurable brand identity overrides for `<sbc-side-nav>`. */
export interface SideNavBrandConfig {
  readonly label?: string | undefined;
  readonly badge?: string | undefined;
  readonly tagline?: string | undefined;
  readonly href?: string | undefined;
  readonly svg?: string | undefined;
  readonly hideBrand?: boolean | undefined;
}

/** Resolved brand payload passed into `renderSideNavMarkup`. */
export interface ResolvedSideNavBrand {
  readonly logoMark: string;
  readonly appName: string;
  readonly tagline: string;
  readonly href?: string | undefined;
  readonly svg?: string | undefined;
  readonly hideBrand?: boolean | undefined;
}

/** Merges explicit `brand` property, scalar attributes, and active theme brand fallback. */
export const resolveSideNavBrand = (
  el: HTMLElement,
  explicit: SideNavBrandConfig | null,
  themeBrand: ThemeBrand,
): ResolvedSideNavBrand => {
  const attrHide = el.hasAttribute?.('hide-brand') && el.getAttribute('hide-brand') !== 'false';
  return {
    logoMark: explicit?.badge ?? el.getAttribute?.('brand-badge') ?? themeBrand.logoMark,
    appName: explicit?.label ?? el.getAttribute?.('brand-label') ?? themeBrand.appName,
    tagline: explicit?.tagline ?? themeBrand.tagline,
    href: explicit?.href ?? el.getAttribute?.('brand-href') ?? undefined,
    svg: explicit?.svg,
    hideBrand: explicit?.hideBrand ?? attrHide,
  };
};

/** Mirrors `SideNavBrandConfig` scalar fields onto host element attributes. */
export const syncSideNavBrandAttributes = (el: HTMLElement, brand: SideNavBrandConfig | null): void => {
  const setOrRemove = (attr: string, value: string | undefined): void => {
    if (value !== undefined) el.setAttribute?.(attr, value);
    else el.removeAttribute?.(attr);
  };
  setOrRemove('brand-label', brand?.label);
  setOrRemove('brand-badge', brand?.badge);
  setOrRemove('brand-href', brand?.href);
  el.toggleAttribute?.('hide-brand', Boolean(brand?.hideBrand));
};

/** Renders the clickable brand home button/link with SVG or monogram emblem. */
export const renderBrandHomeHtml = (brand: ResolvedSideNavBrand, includeTagline: boolean): string => {
  const emblemHtml = brand.svg
    ? `<span class="emblem emblem-svg" aria-hidden="true">${brand.svg}</span>`
    : `<span class="emblem" aria-hidden="true">${escapeHtml(brand.logoMark)}</span>`;
  const nameHtml = `<span class="brand-name">${escapeHtml(brand.appName)}</span>`;
  const innerCopy = includeTagline
    ? `<span class="brand-copy">${nameHtml}<span class="brand-sub">${escapeHtml(brand.tagline)}</span></span>`
    : nameHtml;
  const ariaLabel = `${escapeHtml(brand.appName)} — Home`;

  if (brand.href) {
    const href = escapeHtml(brand.href);
    return `<a class="brand-home" href="${href}" data-brand-home="true" data-brand-href="${href}" aria-label="${ariaLabel}">${emblemHtml}${innerCopy}</a>`;
  }
  return `<button type="button" class="brand-home" data-brand-home="true" aria-label="${ariaLabel}">${emblemHtml}${innerCopy}</button>`;
};

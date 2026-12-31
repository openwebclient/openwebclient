import { SBC_BREAKPOINTS, SBC_Z_INDEX } from '@openwebclient/ui-tokens/layout';
import { WORKBENCH_PANEL_STYLES } from './workbenchPanelStyles.ts';

/**
 * Shared semantic app-shell layout CSS covering skip-link, safe-area container,
 * persona/tour/glossary slots, cinema home rails, route headers, unified action/filter pills,
 * empty cards, panel/comics slots, and progressive-disclosure devtools dock.
 */
export const APP_SHELL_STYLES = [
  `.sbc-skip-link{position:fixed;top:12px;inset-inline-start:16px;z-index:${SBC_Z_INDEX.SKIP_LINK};min-height:44px;display:inline-flex;align-items:center;padding:.55rem 1rem;border-radius:8px;background:var(--sbc-surface,#ffffff);color:var(--sbc-canvas,#0b0c10);font-weight:700;text-decoration:none;opacity:0;pointer-events:none;clip-path:inset(50%);transition:opacity 140ms ease}`,
  `.sbc-skip-link:focus,.sbc-skip-link:focus-visible{opacity:1;pointer-events:auto;clip-path:none;outline:2px solid var(--sbc-primary,#e50914);outline-offset:2px}`,
  `.sbc-shell{container-type:inline-size;container-name:sbc-shell;display:flex;flex-direction:column;padding:var(--sbc-safe-area-inset,0px);min-height:100vh;min-height:100dvh;width:100%;max-width:100%;overflow-x:clip}`,
  `.sbc-shell[data-nav-chrome="collapsed-rail"]{flex-direction:row;flex-wrap:wrap}`,
  `.sbc-shell[data-nav-chrome="bottom-bar"],.sbc-shell[data-nav-layout="bottom-bar"]{padding-bottom:72px}`,
  `.sbc-shell[data-dogfood-preview="true"]{border-inline:1px solid var(--sbc-border-strong,color-mix(in srgb,currentColor 16%,transparent));box-shadow:var(--sbc-hero-shadow,0 0 48px color-mix(in srgb,#000000 55%,transparent))}`,
  `.sbc-shell[data-layout-mode="tv-10ft"],.sbc-shell[data-layout-mode="tv-compact"]{display:grid;grid-template-columns:72px minmax(0,1fr)}`,
  `.sbc-main{padding:0;display:flex;flex-direction:column;gap:0;width:100%;min-width:0;max-width:100%;flex:1;overflow-wrap:anywhere}`,
  `.sbc-persona-slot{padding:.85rem var(--sbc-slot-x,2.25rem) 0;width:100%;min-width:0}`,
  `.sbc-tour-slot{position:relative;z-index:${SBC_Z_INDEX.TOUR_SLOT};height:0;overflow:visible;pointer-events:none}`,
  `.sbc-tour-slot > sbc-guided-tour{position:absolute;top:.9rem;inset-inline:var(--sbc-slot-x,2.25rem);width:auto;pointer-events:auto}`,
  `.sbc-main:not([data-active-view="home"]) .sbc-tour-slot,.sbc-tour-slot:has(> sbc-guided-tour[hidden]),.sbc-tour-slot[hidden]{display:none;padding:0}`,
  `sbc-guided-tour:not(:defined),sbc-persona-lens:not(:defined){display:none}`,
  `main > section[id$="-view"],.sbc-main > section[data-panel]{flex:1 0 auto;min-height:65dvh}`,
  `.sbc-main > section[data-panel]{transition:opacity 120ms ease}`,
  `.sbc-main[data-route-loading="true"] > section[data-panel]{opacity:.72}`,
  `@media (prefers-reduced-motion:reduce){.sbc-main > section[data-panel]{transition:none}}`,
  `.sbc-surface-bottom{padding:0 var(--sbc-slot-x,2.25rem) 2.5rem;width:100%;min-width:0;flex:0 0 100%}`,
  `.workbench-lab-panels{display:flex;flex-direction:column;gap:.85rem;margin-bottom:1.25rem}`,
  `.sbc-home-rails{position:relative;z-index:${SBC_Z_INDEX.HOME_RAILS};margin-top:0;padding:1rem var(--sbc-slot-x,2.25rem) 2.5rem;display:flex;flex-direction:column;gap:.85rem;min-width:0;max-width:100%}`,
  `.sbc-devtools-dock{position:fixed;top:14px;inset-inline-end:20px;z-index:${SBC_Z_INDEX.DEVTOOLS_DOCK};display:flex;align-items:center;gap:.5rem}`,
  `.sbc-action-pill,.filter-pill{min-height:44px;padding:.48rem .96rem;border-radius:var(--sbc-radius-pill,999px);border:1px solid var(--sbc-border,color-mix(in srgb,currentColor 14%,transparent));background:var(--sbc-surface,#14161d);color:var(--sbc-text,#f5f7fa);font-size:.84rem;font-weight:700;cursor:pointer;touch-action:manipulation;box-shadow:var(--sbc-specular-top,inset 0 1px 0 color-mix(in srgb,#ffffff 6%,transparent));transition:border-color 140ms ease,box-shadow 140ms ease,background 140ms ease,transform 120ms ease}`,
  `.sbc-action-pill.active,.filter-pill.active{background:var(--sbc-text,#ffffff);color:var(--sbc-canvas,#0b0c10);border-color:var(--sbc-text,#ffffff)}`,
  `.sbc-action-pill:hover,.sbc-action-pill:focus-visible,.filter-pill:hover,.filter-pill:focus-visible{border-color:var(--sbc-border-accent,#ffffff);box-shadow:var(--sbc-focus-glow,0 0 0 2px #ffffff);outline:none}`,
  `.sbc-shell:is([data-layout-mode="tablet-split"],[data-layout-mode="mobile-compact"]){--sbc-slot-x:1rem}`,
  `@media (max-width:${SBC_BREAKPOINTS.TABLET}px){.sbc-shell{--sbc-slot-x:1rem}}`,
  `@media (max-width:${SBC_BREAKPOINTS.TABLET_SM}px){.sbc-devtools-dock{top:auto;bottom:calc(74px + env(safe-area-inset-bottom,0px));inset-inline-end:12px;gap:.4rem;padding:.25rem .35rem;border-radius:999px;background:var(--sbc-surface-glass,var(--sbc-surface,#14161d));border:1px solid var(--sbc-border-strong,color-mix(in srgb,currentColor 14%,transparent))}}`,
  `html[data-ui-mode="mobile"] .sbc-devtools-dock{top:auto;bottom:calc(74px + env(safe-area-inset-bottom,0px));inset-inline-end:12px;gap:.4rem;padding:.25rem .35rem;border-radius:999px;background:var(--sbc-surface-glass,var(--sbc-surface,#14161d));border:1px solid var(--sbc-border-strong,color-mix(in srgb,currentColor 14%,transparent))}`,
  WORKBENCH_PANEL_STYLES,
].join('\n');

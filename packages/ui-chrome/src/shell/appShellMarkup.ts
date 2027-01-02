import { escapeHtml } from '@openwebclient/primitives/html';
import { CHROME_LABEL_KEY, resolveChromeCopy } from '../chrome/chromeCopy.ts';

/** Canonical navigation layout variants accepted by `renderAppShellMarkup`. */
export const APP_SHELL_NAV_LAYOUT = /*#__PURE__*/ Object.freeze({
  TOP_BAR: 'top-bar',
  LEFT_RAIL: 'left-rail',
  BOTTOM_BAR: 'bottom-bar',
} as const);

/** Navigation layout variant accepted by `renderAppShellMarkup`. */
export type AppShellNavLayout = (typeof APP_SHELL_NAV_LAYOUT)[keyof typeof APP_SHELL_NAV_LAYOUT];

/** Options for rendering the semantic OpenClient app shell markup. */
export interface AppShellMarkupOptions {
  readonly safeAreaInsetPx?: number;
  readonly classPrefix?: string;
  readonly navId?: string;
  readonly mainId?: string;
  readonly personaSlot?: boolean;
  readonly personaId?: string;
  readonly notificationsId?: string;
  readonly tourSlot?: boolean;
  readonly tourId?: string;
  readonly tourSlotId?: string;
  readonly viewHostId?: string;
  readonly viewHostHtml?: string;
  readonly glossaryId?: string;
  readonly glossaryHeading?: string;
  readonly audioBarId?: string;
  readonly diagnosticsId?: string;
  readonly layoutInspectorId?: string;
  readonly devToolsId?: string;
  readonly activeView?: string;
  readonly navLayout?: AppShellNavLayout;
  readonly extraMainTopHtml?: string;
  readonly extraFooterTopHtml?: string;
}

/** Options for rendering a unified route header block. */
export interface RouteHeaderOptions {
  readonly title: string;
  readonly subtitle?: string;
  readonly headingId?: string;
  readonly subtitleId?: string;
  readonly actionHtml?: string;
  readonly className?: string;
}

/** Options for rendering a unified action/filter pill button. */
export interface ActionPillOptions {
  readonly label: string;
  readonly id?: string;
  readonly active?: boolean;
  readonly hidden?: boolean;
  readonly className?: string;
  readonly dataAttrs?: Readonly<Record<string, string>>;
}

/** Renders a unified route header with optional action control slot. */
export const renderRouteHeader = (options: RouteHeaderOptions): string => {
  const cls = options.className ? `sbc-panel-header ${escapeHtml(options.className)}` : 'sbc-panel-header';
  const hId = options.headingId ? ` id="${escapeHtml(options.headingId)}" tabindex="-1"` : '';
  const pId = options.subtitleId ? ` id="${escapeHtml(options.subtitleId)}"` : '';
  const sub = options.subtitle ? `<p${pId}>${escapeHtml(options.subtitle)}</p>` : '';
  const copy = `<div class="sbc-panel-header-copy"><h1${hId}>${escapeHtml(options.title)}</h1>${sub}</div>`;
  return `<div class="${cls}">${copy}${options.actionHtml ?? ''}</div>`;
};

/** Renders a unified focusable action/filter pill button. */
export const renderActionPill = (options: ActionPillOptions): string => {
  const classes = ['sbc-action-pill', options.className ?? '', options.active ? 'active' : ''].filter(Boolean).join(' ');
  const idAttr = options.id ? ` id="${escapeHtml(options.id)}"` : '';
  const hiddenAttr = options.hidden ? ' hidden' : '';
  const data = options.dataAttrs
    ? Object.entries(options.dataAttrs).map(([k, v]) => ` data-${escapeHtml(k)}="${escapeHtml(v)}"`).join('')
    : '';
  return `<button type="button"${idAttr} class="${classes}" data-focusable="true"${data}${hiddenAttr}>${escapeHtml(options.label)}</button>`;
};

/**
 * Renders the semantic OpenClient app shell covering skip-link, `<sbc-side-nav>`,
 * `<main>` safe-area container, persona/tour/glossary slots, floating `<sbc-notification-center>`,
 * `<sbc-audio-mini-player>`, and progressive-disclosure `<sbc-layout-inspector>` + `<sbc-devtools-overlay>` dock.
 */
export const renderAppShellMarkup = (opts: AppShellMarkupOptions = {}): string => {
  const p = opts.classPrefix ?? 'sbc';
  const safe = opts.safeAreaInsetPx ?? 0;

  const mainId = escapeHtml(opts.mainId ?? `${p}-main`);
  const navId = escapeHtml(opts.navId ?? `${p}-nav`);
  const personaId = escapeHtml(opts.personaId ?? `${p}-persona-lens`);
  const notifsId = escapeHtml(opts.notificationsId ?? `${p}-notifs`);

  const tourSlotId = escapeHtml(opts.tourSlotId ?? `${p}-tour-slot`);
  const tourId = escapeHtml(opts.tourId ?? `${p}-guided-tour`);
  const viewId = escapeHtml(opts.viewHostId ?? `${p}-view`);
  const glossaryId = escapeHtml(opts.glossaryId ?? `${p}-glossary`);

  const glossaryHeading = escapeHtml(opts.glossaryHeading ?? resolveChromeCopy(CHROME_LABEL_KEY.SHELL_GLOSSARY_HEADING));
  const audioId = escapeHtml(opts.audioBarId ?? `${p}-audio-bar`);
  const diagId = escapeHtml(opts.diagnosticsId ?? 'diagnostics');
  const inspId = escapeHtml(opts.layoutInspectorId ?? `${p}-layout-inspector`);

  const devId = escapeHtml(opts.devToolsId ?? `${p}-devtools`);
  const navLayout = escapeHtml(opts.navLayout ?? 'top-bar');
  const activeView = escapeHtml(opts.activeView ?? 'home');
  const viewContent = opts.viewHostHtml ?? '';
  const includePersonaSlot = opts.personaSlot ?? true;
  const includeTourSlot = opts.tourSlot ?? true;

  return [
    `<a class="${p}-skip-link" href="#${mainId}">${escapeHtml(resolveChromeCopy(CHROME_LABEL_KEY.SHELL_SKIP_LINK))}</a>`,
    `<div class="${p}-shell" data-safe-area-inset="${safe}">`,
    `<sbc-side-nav id="${navId}" layout="${navLayout}"></sbc-side-nav>`,
    `<main id="${mainId}" class="${p}-main" data-active-view="${activeView}">`,
    opts.extraMainTopHtml ?? '',
    includePersonaSlot ? `<div class="${p}-persona-slot"><sbc-persona-lens id="${personaId}" aria-label="${escapeHtml(resolveChromeCopy(CHROME_LABEL_KEY.SHELL_PERSONA_ARIA))}"></sbc-persona-lens></div>` : '',
    `<sbc-notification-center id="${notifsId}"></sbc-notification-center>`,
    includeTourSlot ? `<div id="${tourSlotId}" class="${p}-tour-slot"><sbc-guided-tour id="${tourId}" aria-label="${escapeHtml(resolveChromeCopy(CHROME_LABEL_KEY.SHELL_TOUR_ARIA))}" hidden></sbc-guided-tour></div>` : '',
    opts.viewHostHtml ? viewContent : `<section id="${viewId}"></section>`,
    `<footer class="${p}-surface-bottom">${opts.extraFooterTopHtml ?? ''}<sbc-glossary-panel id="${glossaryId}" heading="${glossaryHeading}"></sbc-glossary-panel></footer>`,
    `<sbc-audio-mini-player id="${audioId}"></sbc-audio-mini-player>`,
    `<pre id="${diagId}" class="${p}-sr-only sbc-sr-only"></pre>`,
    `</main></div>`,
    `<div class="${p}-devtools-dock">`,
    `<sbc-layout-inspector id="${inspId}" hide-trigger></sbc-layout-inspector>`,
    `<sbc-devtools-overlay id="${devId}" compact hide-trigger></sbc-devtools-overlay>`,
    `</div>`,
  ].join('');
};

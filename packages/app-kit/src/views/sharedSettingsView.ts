import { ensureSharedChildEl, renderSharedPanelHeader } from './domHelpers.ts';

/** Minimal `<sbc-settings-router>` element contract. */
export interface SharedSettingsRouterElementLike extends HTMLElement {
  settings?: object | undefined;
  deviceInfo?: object | null | undefined;
  activeTab?: string | undefined;
}

/** Minimal `<sbc-subtitle-previewer>` element contract. */
export interface SharedSubtitlePreviewerElementLike extends HTMLElement {
  subtitleStyle?: object | null | undefined;
}

/** Options for rendering the unified `/settings` union-ceiling view. */
export interface SharedSettingsViewOptions {
  readonly host?: HTMLElement | null;
  readonly settingsRouterEl?: SharedSettingsRouterElementLike | null;
  readonly subtitlePreviewerEl?: SharedSubtitlePreviewerElementLike | null;
  readonly serverSwitcherHostEl?: HTMLElement | null;
  readonly settings: object;
  readonly deviceInfo: object;
  readonly subtitleStyle?: object | null | undefined;
  readonly renderServerSwitcher?: ((host: HTMLElement) => void) | null;
  readonly includeThemeToggle?: boolean;
}

/** Result handles returned by `renderSharedSettingsView`. */
export interface SharedSettingsViewResult {
  readonly settingsRouterEl: SharedSettingsRouterElementLike | null;
  readonly subtitlePreviewerEl: SharedSubtitlePreviewerElementLike | null;
  readonly serverSwitcherHostEl: HTMLElement | null;
}

const projectIntoSlot = (
  routerEl: SharedSettingsRouterElementLike | null,
  child: HTMLElement | null,
  slotName: string,
): void => {
  if (!child) return;
  if (typeof child.setAttribute === 'function') {
    child.setAttribute('slot', slotName);
  }
  if (!routerEl || typeof routerEl.appendChild !== 'function') return;
  const parent = Reflect.get(child, 'parentElement');
  if (parent !== routerEl) {
    routerEl.appendChild(child);
  }
};

/** Renders `/settings` with `<sbc-settings-router>` hosting slotted Appearance, Servers & Gateway, and Captions panes. */
export const renderSharedSettingsView = (
  options: SharedSettingsViewOptions,
): SharedSettingsViewResult => {
  const { host } = options;
  if (host) {
    renderSharedPanelHeader(
      host,
      'Playback & Device Settings',
      'Language, captions, server connections, and active DeviceContext diagnostics.',
    );

    const legacyPanel = host.querySelector('sbc-settings-panel');
    if (legacyPanel) {
      legacyPanel.setAttribute('hidden', '');
      if (legacyPanel instanceof HTMLElement) legacyPanel.hidden = true;
    }
  }

  const routerEl =
    options.settingsRouterEl ??
    (host ? ensureSharedChildEl<SharedSettingsRouterElementLike>(host, 'sbc-settings-router', 'sbc-settings-router') : null);
  if (routerEl) {
    routerEl.settings = options.settings;
    routerEl.deviceInfo = options.deviceInfo;
  }

  if (host && options.includeThemeToggle !== false && typeof document !== 'undefined') {
    const themeToggle = ensureSharedChildEl(host, 'sbc-theme-toggle', 'sbc-theme-toggle');
    projectIntoSlot(routerEl, themeToggle, 'appearance');
  }

  const serverHost =
    options.serverSwitcherHostEl ??
    (host
      ? ensureSharedChildEl(host, '#server-switcher-host, [data-settings-server-slot]', 'div', (el) => {
          el.setAttribute('data-settings-server-slot', 'true');
        })
      : null);
  projectIntoSlot(routerEl, serverHost, 'servers');
  if (serverHost && options.renderServerSwitcher) {
    serverHost.removeAttribute('hidden');
    if (typeof HTMLElement !== 'undefined' && serverHost instanceof HTMLElement) serverHost.hidden = false;
    options.renderServerSwitcher(serverHost);
  } else if (serverHost) {
    serverHost.innerHTML = '';
    serverHost.setAttribute('hidden', '');
    if (typeof HTMLElement !== 'undefined' && serverHost instanceof HTMLElement) serverHost.hidden = true;
  }

  const previewerEl =
    options.subtitlePreviewerEl ??
    (host ? ensureSharedChildEl<SharedSubtitlePreviewerElementLike>(host, 'sbc-subtitle-previewer', 'sbc-subtitle-previewer') : null);
  projectIntoSlot(routerEl, previewerEl, 'subtitles');
  if (previewerEl && options.subtitleStyle !== undefined) {
    previewerEl.subtitleStyle = options.subtitleStyle;
  }

  return {
    settingsRouterEl: routerEl,
    subtitlePreviewerEl: previewerEl,
    serverSwitcherHostEl: serverHost,
  };
};

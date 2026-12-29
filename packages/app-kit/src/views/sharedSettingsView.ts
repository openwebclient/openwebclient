import { ensureSharedChildEl, renderSharedPanelHeader } from './domHelpers.ts';

/** Minimal `<sbc-settings-router>` element contract. */
export interface SharedSettingsRouterElementLike extends HTMLElement {
  settings?: object | undefined;
  deviceInfo?: object | null | undefined;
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

/** Renders the union-ceiling `/settings` view: header, theme toggle, server switcher, `<sbc-settings-router>`, and `<sbc-subtitle-previewer>`. */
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

    if (options.includeThemeToggle !== false && typeof document !== 'undefined') {
      ensureSharedChildEl(host, 'sbc-theme-toggle', 'sbc-theme-toggle');
    }
  }

  const serverHost =
    options.serverSwitcherHostEl ??
    (host ? ensureSharedChildEl(host, '#server-switcher-host, [data-settings-server-slot]', 'div', (el) => {
      el.setAttribute('data-settings-server-slot', 'true');
    }) : null);
  if (serverHost && options.renderServerSwitcher) {
    options.renderServerSwitcher(serverHost);
  }

  const routerEl =
    options.settingsRouterEl ??
    (host ? ensureSharedChildEl<SharedSettingsRouterElementLike>(host, 'sbc-settings-router', 'sbc-settings-router') : null);
  if (routerEl) {
    routerEl.settings = options.settings;
    routerEl.deviceInfo = options.deviceInfo;
  }

  const previewerEl =
    options.subtitlePreviewerEl ??
    (host ? ensureSharedChildEl<SharedSubtitlePreviewerElementLike>(host, 'sbc-subtitle-previewer', 'sbc-subtitle-previewer') : null);
  if (previewerEl && options.subtitleStyle !== undefined) {
    previewerEl.subtitleStyle = options.subtitleStyle;
  }

  return {
    settingsRouterEl: routerEl,
    subtitlePreviewerEl: previewerEl,
    serverSwitcherHostEl: serverHost,
  };
};

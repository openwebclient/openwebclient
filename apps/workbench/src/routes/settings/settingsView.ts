import { renderSharedSettingsView } from '@openwebclient/app-kit/views';
import { selectPlayerState, selectSettings } from '../../shared/index.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders `/settings` with `<sbc-settings-router>`, `<sbc-subtitle-previewer>`, theme toggle, server switcher, and diagnostics. */
export const renderSettingsView = (ctx: WorkbenchViewRenderContext): void => {
  const settings = selectSettings(ctx.store);
  const deviceInfo = {
    targetId: ctx.deviceContext.targetId,
    clientClass: ctx.deviceContext.clientClass,
    inputMode: ctx.inputManager.getMode(),
    backendId: ctx.activeBackend?.backendId ?? 'local',
    capabilities: ctx.activeBackend?.capabilitiesSummary ?? 'local',
    basePath: ctx.router.basePath,
    packaged: ctx.router.packaged,
    playbackProfile: ctx.deviceContext.playbackProfile,
  };
  const host =
    ctx.els.panels.find((panel) => panel.dataset['panel'] === 'settings') ??
    ctx.els.settingsEl?.parentElement ??
    null;

  if (ctx.els.settingsEl) {
    ctx.els.settingsEl.settings = settings;
    ctx.els.settingsEl.deviceInfo = deviceInfo;
  }

  renderSharedSettingsView({
    host,
    serverSwitcherHostEl: ctx.els.serverSwitcherEl ?? null,
    settings,
    deviceInfo,
    subtitleStyle: selectPlayerState(ctx.player).subtitleStyle ?? null,
    renderServerSwitcher: ctx.renderServerSwitcher ?? null,
    includeThemeToggle: true,
  });
};

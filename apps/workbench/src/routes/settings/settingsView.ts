import { renderSharedSettingsView } from '@openwebclient/app-kit/views';
import { selectPlayerState, selectSettings, type WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Renders `/settings` with `<sbc-settings-router>`, `<sbc-subtitle-previewer>`, theme toggle, and `<sbc-server-switcher>`. */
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

  renderSharedSettingsView({
    host: ctx.viewHost,
    settings,
    deviceInfo,
    subtitleStyle: selectPlayerState(ctx.player).subtitleStyle ?? null,
    renderServerSwitcher: ctx.activeBackend?.flavor === 'jellyfin' ? (ctx.renderServerSwitcher ?? null) : null,
    includeThemeToggle: true,
  });
};

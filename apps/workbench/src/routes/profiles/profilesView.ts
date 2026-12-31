import { ensureSharedChildEl, renderSharedPanelHeader } from '@openwebclient/app-kit/views/dom';
import { renderSharedProfilesView } from '@openwebclient/app-kit/views/media';
import type { SbcProfileSwitcher } from '@openwebclient/ui-account';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

/** Renders the `/profiles` household viewer profile switcher view. */
export const renderProfilesView = (ctx: WorkbenchViewRenderContext): void => {
  const host = ctx.viewHost;
  if (!host || !ctx.activeBackend) return;
  renderSharedPanelHeader(host, 'Household Profiles', 'Switch active household viewer profiles without reloading the page.');
  const profilesEl = ensureSharedChildEl<SbcProfileSwitcher>(host, '#profiles', SBC_TAGS.PROFILE_SWITCHER, (el) => {
    el.id = 'profiles';
  });
  renderSharedProfilesView({ profilesEl, profiles: ctx.activeBackend.profiles });
};

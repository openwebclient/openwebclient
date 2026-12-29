import { renderSharedProfilesView } from '@openwebclient/app-kit/views';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

/** Populates `/profiles` `<sbc-profile-switcher>` from the active backend snapshot. */
export const renderProfilesView = (ctx: WorkbenchViewRenderContext): void => {
  if (!ctx.activeBackend) return;
  renderSharedProfilesView({
    profilesEl: ctx.els.profilesEl,
    profiles: ctx.activeBackend.profiles,
  });
};

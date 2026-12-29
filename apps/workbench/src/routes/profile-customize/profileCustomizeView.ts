import { resolvePanelHost, type WorkbenchViewRenderContext } from '../../shared/index.ts';
import { renderSharedProfileCustomizeView } from '@openwebclient/app-kit/views';

/** Renders the `/profile-customize` editor view in Workbench. */
export const renderProfileCustomizeView = (ctx: WorkbenchViewRenderContext): void => {
  const host = resolvePanelHost(ctx, 'profile-customize');
  if (!host) return;

  const profiles = (ctx.activeBackend?.profiles ?? []).map((p, i) => ({
    id: p.id ?? `profile-${i}`,
    name: p.name ?? 'Profile',
    isPrimary: i === 0,
  }));

  renderSharedProfileCustomizeView({
    host,
    ...(profiles[0]?.id ? { profileId: profiles[0].id } : {}),
    profileName: profiles[0]?.name || 'Primary',
    profiles,
  });
};

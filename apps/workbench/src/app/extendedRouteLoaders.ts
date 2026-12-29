import type { WorkbenchViewId, WorkbenchViewRenderer } from '../shared/index.ts';

type WorkbenchRouteLoader = () => Promise<WorkbenchViewRenderer>;

const EXTENDED_LOADERS: Readonly<Partial<Record<WorkbenchViewId, WorkbenchRouteLoader>>> = {
  libraries: async () => (await import('../routes/libraries/index.ts')).renderLibrariesView,
  music: async () => (await import('../routes/music/index.ts')).renderMusicView,
  photos: async () => (await import('../routes/photos/index.ts')).renderPhotosView,
  downloads: async () => (await import('../routes/downloads/index.ts')).renderDownloadsView,
  history: async () => (await import('../routes/history/index.ts')).renderHistoryView,
  lists: async () => (await import('../routes/lists/index.ts')).renderListsView,
  calendar: async () => (await import('../routes/calendar/index.ts')).renderCalendarView,
  cast: async () => (await import('../routes/cast/index.ts')).renderCastView,
  community: async () => (await import('../routes/community/index.ts')).renderCommunityView,
  syncplay: async () => (await import('../routes/syncplay/index.ts')).renderSyncplayView,
  'live-countdown': async () => (await import('../routes/live-countdown/index.ts')).renderLiveCountdownView,
  'end-slate': async () => (await import('../routes/end-slate/index.ts')).renderEndSlateView,
  auth: async () => (await import('../routes/auth/index.ts')).renderAuthView,
  'profile-customize': async () => (await import('../routes/profile-customize/index.ts')).renderProfileCustomizeView,
  plans: async () => (await import('../routes/plans/index.ts')).renderPlansView,
  onboarding: async () => (await import('../routes/onboarding/index.ts')).renderOnboardingView,
  migration: async () => (await import('../routes/migration/index.ts')).renderMigrationView,
  'soft-register': async () => (await import('../routes/soft-register/index.ts')).renderSoftRegisterView,
  tos: async () => (await import('../routes/tos/index.ts')).renderTosView,
  servers: async () => (await import('../routes/servers/index.ts')).renderServersView,
  admin: async () => (await import('../routes/admin/index.ts')).renderAdminView,
  wizard: async () => (await import('../routes/wizard/index.ts')).renderWizardView,
  metadata: async () => (await import('../routes/metadata/index.ts')).renderMetadataView,
  'force-update': async () => (await import('../routes/force-update/index.ts')).renderForceUpdateView,
  'session-expired': async () => (await import('../routes/session-expired/index.ts')).renderSessionExpiredView,
  error: async () => (await import('../routes/error/index.ts')).renderErrorView,
};

/** Dynamically loads an extended Workbench route renderer on demand. */
export const loadExtendedWorkbenchRoute = async (
  view: WorkbenchViewId,
): Promise<WorkbenchViewRenderer | null> => {
  const loader = EXTENDED_LOADERS[view];
  return loader ? loader() : null;
};

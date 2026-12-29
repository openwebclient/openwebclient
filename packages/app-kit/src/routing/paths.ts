const seg = (value: string): string => encodeURIComponent(value);

/** Typed path builders for all 39 canonical OpenClient application routes. */
export const APP_PATHS = /*#__PURE__*/ Object.freeze({
  home: (): string => '/',
  browse: (): string => '/browse',
  library: (id: string): string => `/library/${seg(id)}`,
  details: (id: string): string => `/details/${seg(id)}`,
  player: (id?: string, startTimeSec?: number): string => {
    const base = id ? `/player/${seg(id)}` : '/player';
    return typeof startTimeSec === 'number' && Number.isFinite(startTimeSec) && startTimeSec > 0
      ? `${base}?t=${Math.floor(startTimeSec)}`
      : base;
  },
  watch: (id: string): string => `/watch/${seg(id)}`,
  liveTv: (): string => '/live-tv',
  comics: (): string => '/comics',
  reader: (id?: string, page?: number): string => {
    const base = id ? `/reader/${seg(id)}` : '/reader';
    return typeof page === 'number' && Number.isFinite(page) ? `${base}?page=${Math.max(1, Math.floor(page))}` : base;
  },
  watchlist: (): string => '/watchlist',
  openMedia: (): string => '/open-media',
  search: (query?: string): string => {
    const trimmed = typeof query === 'string' ? query.trim() : '';
    return trimmed ? `/search?q=${seg(trimmed)}` : '/search';
  },
  profiles: (): string => '/profiles',
  settings: (): string => '/settings',
  libraries: (): string => '/libraries',
  music: (): string => '/music',
  photos: (): string => '/photos',
  downloads: (): string => '/downloads',
  history: (): string => '/history',
  lists: (): string => '/lists',
  calendar: (): string => '/calendar',
  cast: (): string => '/cast',
  community: (id: string): string => `/community/${seg(id)}`,
  syncplay: (): string => '/syncplay',
  liveCountdown: (id: string): string => `/live-countdown/${seg(id)}`,
  endSlate: (): string => '/end-slate',
  auth: (): string => '/auth',
  profileCustomize: (): string => '/profile-customize',
  plans: (): string => '/plans',
  onboarding: (): string => '/onboarding',
  migration: (): string => '/migration',
  softRegister: (): string => '/soft-register',
  tos: (): string => '/tos',
  servers: (): string => '/servers',
  admin: (): string => '/admin',
  wizard: (): string => '/wizard',
  metadata: (id: string): string => `/metadata/${seg(id)}`,
  forceUpdate: (): string => '/force-update',
  sessionExpired: (): string => '/session-expired',
  error: (): string => '/error',
});

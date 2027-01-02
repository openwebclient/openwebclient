import { PLAYER_ELEMENT_SELECTOR } from './playback/playerElementSelectors.ts';

/** Queried shadow DOM element handles backing `SbcVideoPlayer` integrated HUD controls and overlays. */
export interface PlayerElements {
  stage: HTMLElement;
  viewport: HTMLElement;
  title: HTMLElement;
  pill: HTMLElement;
  video: HTMLVideoElement;
  loadingOverlay: HTMLElement | null;
  loadingLabel: HTMLElement | null;
  pauseOverlay: HTMLButtonElement | null;
  pauseLabel: HTMLElement | null;
  errorOverlay: HTMLElement | null;
  errorDetail: HTMLElement | null;
  btnRetryStream: HTMLButtonElement | null;
  btnToggleUrl: HTMLButtonElement | null;
  btnToggleQos: HTMLButtonElement | null;
  networkUrlForm: HTMLFormElement | null;
  networkUrlInput: HTMLInputElement | null;
  ratingOverlay: HTMLElement | null;
  subtitleStatus: HTMLElement | null;
  actionToast: HTMLElement | null;
  caption: HTMLElement;
  scrubPreview: HTMLElement;
  scrubThumb: HTMLImageElement | null;
  scrubLabel: HTMLElement | null;
  timeCurrent: HTMLElement;
  scrubber: HTMLInputElement;
  timeDuration: HTMLElement;
  btnPlay: HTMLButtonElement;
  btnFrameBack: HTMLButtonElement | null;
  btnFrameFwd: HTMLButtonElement | null;
  btnAutoplay: HTMLButtonElement | null;
  btnJumpLive: HTMLButtonElement | null;
  btnMute: HTMLButtonElement;
  btnUnmuteOverlay: HTMLButtonElement | null;
  volSlider: HTMLInputElement;
  selRate: HTMLSelectElement;
  selQuality: HTMLSelectElement;
  playbackStatus: HTMLElement | null;
  selAudio: HTMLSelectElement;
  selSub: HTMLSelectElement;
  btnSkip: HTMLButtonElement;
  btnUndoSkip: HTMLButtonElement | null;
  btnSkipMode: HTMLButtonElement | null;
  skipStatus: HTMLElement | null;
  btnPip: HTMLButtonElement;
  btnFs: HTMLButtonElement;
  btnTheater: HTMLButtonElement | null;
  btnShortcuts: HTMLButtonElement | null;
  btnSettings: HTMLButtonElement | null;
  settingsMenu: HTMLElement | null;
  nb: HTMLButtonElement | null;
  db: HTMLButtonElement | null;
  adBanner: HTMLElement;
  upNextBanner: HTMLElement;
  upNextText: HTMLElement;
  nextEpisodeSlot: HTMLElement | null;
  shortcutOverlay: HTMLElement | null;
  errBanner: HTMLElement;
  qosBar: HTMLElement;
}

const queryEl = <T extends Element>(root: ShadowRoot, selector: string, fallbackSelector?: string): T | null =>
  root.querySelector<T>(selector) ?? (fallbackSelector ? root.querySelector<T>(fallbackSelector) : null);

const requireEl = <T extends Element>(root: ShadowRoot, selector: string, fallbackSelector?: string): T => {
  const el = queryEl<T>(root, selector, fallbackSelector);
  if (!el) throw new Error(`Missing required player element: ${selector}`);
  return el;
};

/** Queries all integrated HUD element references from `<sbc-video-player>` ShadowRoot without casts. */
export const queryPlayerElements = (root: ShadowRoot): PlayerElements => {
  return {
    stage: requireEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.STAGE),
    viewport: requireEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.VIEWPORT, PLAYER_ELEMENT_SELECTOR.STAGE),
    title: requireEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.TITLE),
    pill: requireEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.STATUS_PILL),
    video: requireEl<HTMLVideoElement>(root, PLAYER_ELEMENT_SELECTOR.VIDEO),
    loadingOverlay: queryEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.LOADING_OVERLAY),
    loadingLabel: queryEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.LOADING_LABEL),
    pauseOverlay: queryEl<HTMLButtonElement>(root, PLAYER_ELEMENT_SELECTOR.PAUSE_OVERLAY),
    pauseLabel: queryEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.PAUSE_LABEL),
    errorOverlay: queryEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.ERROR_OVERLAY),
    errorDetail: queryEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.ERROR_DETAIL),
    btnRetryStream: queryEl<HTMLButtonElement>(root, PLAYER_ELEMENT_SELECTOR.BTN_RETRY_STREAM),
    btnToggleUrl: queryEl<HTMLButtonElement>(root, PLAYER_ELEMENT_SELECTOR.BTN_TOGGLE_URL),
    btnToggleQos: queryEl<HTMLButtonElement>(root, PLAYER_ELEMENT_SELECTOR.BTN_TOGGLE_QOS),
    networkUrlForm: queryEl<HTMLFormElement>(root, PLAYER_ELEMENT_SELECTOR.NETWORK_URL_FORM),
    networkUrlInput: queryEl<HTMLInputElement>(root, PLAYER_ELEMENT_SELECTOR.NETWORK_URL_INPUT),
    ratingOverlay: queryEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.RATING_OVERLAY),
    subtitleStatus: queryEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.SUBTITLE_STATUS),
    actionToast: queryEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.ACTION_TOAST),
    caption: requireEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.CAPTION),
    scrubPreview: requireEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.SCRUB_PREVIEW),
    scrubThumb: queryEl<HTMLImageElement>(root, PLAYER_ELEMENT_SELECTOR.SCRUB_THUMB),
    scrubLabel: queryEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.SCRUB_LABEL),
    timeCurrent: requireEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.TIME_CURRENT),
    scrubber: requireEl<HTMLInputElement>(root, PLAYER_ELEMENT_SELECTOR.SCRUBBER),
    timeDuration: requireEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.TIME_DURATION),
    btnPlay: requireEl<HTMLButtonElement>(root, PLAYER_ELEMENT_SELECTOR.BTN_PLAY),
    btnFrameBack: queryEl<HTMLButtonElement>(root, PLAYER_ELEMENT_SELECTOR.BTN_FRAME_BACK),
    btnFrameFwd: queryEl<HTMLButtonElement>(root, PLAYER_ELEMENT_SELECTOR.BTN_FRAME_FWD),
    btnAutoplay: queryEl<HTMLButtonElement>(root, PLAYER_ELEMENT_SELECTOR.BTN_AUTOPLAY),
    btnJumpLive: queryEl<HTMLButtonElement>(root, PLAYER_ELEMENT_SELECTOR.BTN_JUMP_LIVE),
    btnMute: requireEl<HTMLButtonElement>(root, PLAYER_ELEMENT_SELECTOR.BTN_MUTE),
    btnUnmuteOverlay: queryEl<HTMLButtonElement>(root, PLAYER_ELEMENT_SELECTOR.BTN_UNMUTE_OVERLAY),
    volSlider: requireEl<HTMLInputElement>(root, PLAYER_ELEMENT_SELECTOR.VOL_SLIDER),
    selRate: requireEl<HTMLSelectElement>(root, PLAYER_ELEMENT_SELECTOR.SEL_RATE),
    selQuality: requireEl<HTMLSelectElement>(root, PLAYER_ELEMENT_SELECTOR.SEL_QUALITY),
    playbackStatus: queryEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.PLAYBACK_STATUS),
    selAudio: requireEl<HTMLSelectElement>(root, PLAYER_ELEMENT_SELECTOR.SEL_AUDIO),
    selSub: requireEl<HTMLSelectElement>(root, PLAYER_ELEMENT_SELECTOR.SEL_SUB),
    btnSkip: requireEl<HTMLButtonElement>(root, PLAYER_ELEMENT_SELECTOR.BTN_SKIP),
    btnUndoSkip: queryEl<HTMLButtonElement>(root, PLAYER_ELEMENT_SELECTOR.BTN_UNDO_SKIP),
    btnSkipMode: queryEl<HTMLButtonElement>(root, PLAYER_ELEMENT_SELECTOR.BTN_SKIP_MODE),
    skipStatus: queryEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.SKIP_STATUS),
    btnPip: requireEl<HTMLButtonElement>(root, PLAYER_ELEMENT_SELECTOR.BTN_PIP),
    btnFs: requireEl<HTMLButtonElement>(root, PLAYER_ELEMENT_SELECTOR.BTN_FS),
    btnTheater: queryEl<HTMLButtonElement>(root, PLAYER_ELEMENT_SELECTOR.BTN_THEATER),
    btnShortcuts: queryEl<HTMLButtonElement>(root, PLAYER_ELEMENT_SELECTOR.BTN_SHORTCUTS),
    btnSettings: queryEl<HTMLButtonElement>(root, PLAYER_ELEMENT_SELECTOR.BTN_SETTINGS),
    settingsMenu: queryEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.SETTINGS_MENU),
    nb: queryEl<HTMLButtonElement>(root, PLAYER_ELEMENT_SELECTOR.BTN_PLAY_NEXT),
    db: queryEl<HTMLButtonElement>(root, PLAYER_ELEMENT_SELECTOR.BTN_DOWNLOAD),
    adBanner: requireEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.AD_BANNER),
    upNextBanner: requireEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.UPNEXT_BANNER),
    upNextText: requireEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.UPNEXT_TEXT),
    nextEpisodeSlot: queryEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.NEXT_EPISODE_SLOT),
    shortcutOverlay: queryEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.SHORTCUT_OVERLAY),
    errBanner: requireEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.ERR_BANNER),
    qosBar: requireEl<HTMLElement>(root, PLAYER_ELEMENT_SELECTOR.QOS_BAR),
  };
};

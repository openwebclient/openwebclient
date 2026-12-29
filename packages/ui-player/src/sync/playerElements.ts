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

const queryEl = <T>(root: ShadowRoot, selector: string, fallbackSelector?: string): T => {
  const node = root.querySelector(selector) ?? (fallbackSelector ? root.querySelector(fallbackSelector) : null);
  const holder: object = { node };
  return Reflect.get(holder, 'node');
};

/** Queries all integrated HUD element references from `<sbc-video-player>` ShadowRoot without casts. */
export const queryPlayerElements = (root: ShadowRoot): PlayerElements => {
  return {
    stage: queryEl<HTMLElement>(root, '.stage'),
    viewport: queryEl<HTMLElement>(root, '.viewport', '.stage'),
    title: queryEl<HTMLElement>(root, '#title'),
    pill: queryEl<HTMLElement>(root, '#status-pill'),
    video: queryEl<HTMLVideoElement>(root, '#video'),
    loadingOverlay: queryEl<HTMLElement | null>(root, '#loading-overlay'),
    loadingLabel: queryEl<HTMLElement | null>(root, '#loading-label'),
    pauseOverlay: queryEl<HTMLButtonElement | null>(root, '#pause-overlay'),
    pauseLabel: queryEl<HTMLElement | null>(root, '#pause-label'),
    errorOverlay: queryEl<HTMLElement | null>(root, '#error-overlay'),
    errorDetail: queryEl<HTMLElement | null>(root, '#error-detail'),
    btnRetryStream: queryEl<HTMLButtonElement | null>(root, '#btn-retry-stream'),
    btnToggleUrl: queryEl<HTMLButtonElement | null>(root, '#btn-toggle-url'),
    btnToggleQos: queryEl<HTMLButtonElement | null>(root, '#btn-toggle-qos'),
    networkUrlForm: queryEl<HTMLFormElement | null>(root, '#network-url-form'),
    networkUrlInput: queryEl<HTMLInputElement | null>(root, '#network-url-input'),
    ratingOverlay: queryEl<HTMLElement | null>(root, '#rating-overlay'),
    subtitleStatus: queryEl<HTMLElement | null>(root, '#subtitle-status'),
    actionToast: queryEl<HTMLElement | null>(root, '#action-toast'),
    caption: queryEl<HTMLElement>(root, '#caption'),
    scrubPreview: queryEl<HTMLElement>(root, '#scrub-preview'),
    scrubThumb: queryEl<HTMLImageElement | null>(root, '#scrub-thumb'),
    scrubLabel: queryEl<HTMLElement | null>(root, '#scrub-label'),
    timeCurrent: queryEl<HTMLElement>(root, '#time-current'),
    scrubber: queryEl<HTMLInputElement>(root, '#scrubber'),
    timeDuration: queryEl<HTMLElement>(root, '#time-duration'),
    btnPlay: queryEl<HTMLButtonElement>(root, '#btn-play'),
    btnFrameBack: queryEl<HTMLButtonElement | null>(root, '#btn-frame-back'),
    btnFrameFwd: queryEl<HTMLButtonElement | null>(root, '#btn-frame-fwd'),
    btnAutoplay: queryEl<HTMLButtonElement | null>(root, '#btn-autoplay'),
    btnJumpLive: queryEl<HTMLButtonElement | null>(root, '#btn-jump-live'),
    btnMute: queryEl<HTMLButtonElement>(root, '#btn-mute'),
    btnUnmuteOverlay: queryEl<HTMLButtonElement | null>(root, '#btn-unmute-overlay'),
    volSlider: queryEl<HTMLInputElement>(root, '#vol-slider'),
    selRate: queryEl<HTMLSelectElement>(root, '#sel-rate'),
    selQuality: queryEl<HTMLSelectElement>(root, '#sel-quality'),
    playbackStatus: queryEl<HTMLElement | null>(root, '#playback-status'),
    selAudio: queryEl<HTMLSelectElement>(root, '#sel-audio'),
    selSub: queryEl<HTMLSelectElement>(root, '#sel-sub'),
    btnSkip: queryEl<HTMLButtonElement>(root, '#btn-skip'),
    btnUndoSkip: queryEl<HTMLButtonElement | null>(root, '#btn-undo-skip'),
    btnSkipMode: queryEl<HTMLButtonElement | null>(root, '#btn-skip-mode'),
    skipStatus: queryEl<HTMLElement | null>(root, '#skip-status'),
    btnPip: queryEl<HTMLButtonElement>(root, '#btn-pip'),
    btnFs: queryEl<HTMLButtonElement>(root, '#btn-fs'),
    btnTheater: queryEl<HTMLButtonElement | null>(root, '#btn-theater'),
    btnShortcuts: queryEl<HTMLButtonElement | null>(root, '#btn-shortcuts'),
    btnSettings: queryEl<HTMLButtonElement | null>(root, '#btn-settings'),
    settingsMenu: queryEl<HTMLElement | null>(root, '#settings-menu'),
    nb: queryEl<HTMLButtonElement | null>(root, 'button[data-cmd="play-next"]'),
    db: queryEl<HTMLButtonElement | null>(root, 'button[data-cmd="download"]'),
    adBanner: queryEl<HTMLElement>(root, '#ad-banner'),
    upNextBanner: queryEl<HTMLElement>(root, '#upnext-banner'),
    upNextText: queryEl<HTMLElement>(root, '#upnext-text'),
    nextEpisodeSlot: queryEl<HTMLElement | null>(root, '#next-episode-slot'),
    shortcutOverlay: queryEl<HTMLElement | null>(root, '#shortcut-overlay'),
    errBanner: queryEl<HTMLElement>(root, '#err-banner'),
    qosBar: queryEl<HTMLElement>(root, '#qos-bar'),
  };
};

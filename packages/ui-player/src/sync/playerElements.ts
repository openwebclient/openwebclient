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
    stage: requireEl<HTMLElement>(root, '.stage'),
    viewport: requireEl<HTMLElement>(root, '.viewport', '.stage'),
    title: requireEl<HTMLElement>(root, '#title'),
    pill: requireEl<HTMLElement>(root, '#status-pill'),
    video: requireEl<HTMLVideoElement>(root, '#video'),
    loadingOverlay: queryEl<HTMLElement>(root, '#loading-overlay'),
    loadingLabel: queryEl<HTMLElement>(root, '#loading-label'),
    pauseOverlay: queryEl<HTMLButtonElement>(root, '#pause-overlay'),
    pauseLabel: queryEl<HTMLElement>(root, '#pause-label'),
    errorOverlay: queryEl<HTMLElement>(root, '#error-overlay'),
    errorDetail: queryEl<HTMLElement>(root, '#error-detail'),
    btnRetryStream: queryEl<HTMLButtonElement>(root, '#btn-retry-stream'),
    btnToggleUrl: queryEl<HTMLButtonElement>(root, '#btn-toggle-url'),
    btnToggleQos: queryEl<HTMLButtonElement>(root, '#btn-toggle-qos'),
    networkUrlForm: queryEl<HTMLFormElement>(root, '#network-url-form'),
    networkUrlInput: queryEl<HTMLInputElement>(root, '#network-url-input'),
    ratingOverlay: queryEl<HTMLElement>(root, '#rating-overlay'),
    subtitleStatus: queryEl<HTMLElement>(root, '#subtitle-status'),
    actionToast: queryEl<HTMLElement>(root, '#action-toast'),
    caption: requireEl<HTMLElement>(root, '#caption'),
    scrubPreview: requireEl<HTMLElement>(root, '#scrub-preview'),
    scrubThumb: queryEl<HTMLImageElement>(root, '#scrub-thumb'),
    scrubLabel: queryEl<HTMLElement>(root, '#scrub-label'),
    timeCurrent: requireEl<HTMLElement>(root, '#time-current'),
    scrubber: requireEl<HTMLInputElement>(root, '#scrubber'),
    timeDuration: requireEl<HTMLElement>(root, '#time-duration'),
    btnPlay: requireEl<HTMLButtonElement>(root, '#btn-play'),
    btnFrameBack: queryEl<HTMLButtonElement>(root, '#btn-frame-back'),
    btnFrameFwd: queryEl<HTMLButtonElement>(root, '#btn-frame-fwd'),
    btnAutoplay: queryEl<HTMLButtonElement>(root, '#btn-autoplay'),
    btnJumpLive: queryEl<HTMLButtonElement>(root, '#btn-jump-live'),
    btnMute: requireEl<HTMLButtonElement>(root, '#btn-mute'),
    btnUnmuteOverlay: queryEl<HTMLButtonElement>(root, '#btn-unmute-overlay'),
    volSlider: requireEl<HTMLInputElement>(root, '#vol-slider'),
    selRate: requireEl<HTMLSelectElement>(root, '#sel-rate'),
    selQuality: requireEl<HTMLSelectElement>(root, '#sel-quality'),
    playbackStatus: queryEl<HTMLElement>(root, '#playback-status'),
    selAudio: requireEl<HTMLSelectElement>(root, '#sel-audio'),
    selSub: requireEl<HTMLSelectElement>(root, '#sel-sub'),
    btnSkip: requireEl<HTMLButtonElement>(root, '#btn-skip'),
    btnUndoSkip: queryEl<HTMLButtonElement>(root, '#btn-undo-skip'),
    btnSkipMode: queryEl<HTMLButtonElement>(root, '#btn-skip-mode'),
    skipStatus: queryEl<HTMLElement>(root, '#skip-status'),
    btnPip: requireEl<HTMLButtonElement>(root, '#btn-pip'),
    btnFs: requireEl<HTMLButtonElement>(root, '#btn-fs'),
    btnTheater: queryEl<HTMLButtonElement>(root, '#btn-theater'),
    btnShortcuts: queryEl<HTMLButtonElement>(root, '#btn-shortcuts'),
    btnSettings: queryEl<HTMLButtonElement>(root, '#btn-settings'),
    settingsMenu: queryEl<HTMLElement>(root, '#settings-menu'),
    nb: queryEl<HTMLButtonElement>(root, 'button[data-cmd="play-next"]'),
    db: queryEl<HTMLButtonElement>(root, 'button[data-cmd="download"]'),
    adBanner: requireEl<HTMLElement>(root, '#ad-banner'),
    upNextBanner: requireEl<HTMLElement>(root, '#upnext-banner'),
    upNextText: requireEl<HTMLElement>(root, '#upnext-text'),
    nextEpisodeSlot: queryEl<HTMLElement>(root, '#next-episode-slot'),
    shortcutOverlay: queryEl<HTMLElement>(root, '#shortcut-overlay'),
    errBanner: requireEl<HTMLElement>(root, '#err-banner'),
    qosBar: requireEl<HTMLElement>(root, '#qos-bar'),
  };
};

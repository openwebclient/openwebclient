import type { SkipSegment } from '@openwebclient/data-types/media';
import type { ParsedBif } from '@openwebclient/media-parsers/bif';
import type { LibassSubtitleBridge } from '@openwebclient/subtitle-ass/assRendererBridge';
import type { QosMetrics, SubtitleCue } from '@openwebclient/data-types/player';
import { BaseElement, ensureShadowRoot } from '@openwebclient/ui-kit/dom-utils';
import { createBifThumbPreview } from './bifThumbPreview.ts';
import { DEFAULT_SUBTITLE_DIAGNOSTICS, type PlayerDriverLike, type PlayerViewState, type SkipUndoState, type SubtitleDiagnostics, type SubtitleLoadError } from './constants.ts';
import { CAPTION_TRACK_MODE, PLAYER_SKIP_MODE, isPlayerSkipMode } from './playerEnums.ts';
import { createInitialPlayerViewState } from './sync/playerDefaults.ts';
import { getPlayerPreferences, updatePlayerPreferences, type PlayerQualityCeiling, type PlayerSkipMode } from './sync/playerPreferences.ts';
import { setPlayerPlaybackSpeed, setPlayerQualityCeiling } from './controllers/playback/playbackPreferencesController.ts';
import { clearSkipTracking, getSkipUiState } from './controllers/skipSegmentController.ts';
import { loadPlayerMedia, type LoadPlayerMediaOptions } from './controllers/loadMediaController.ts';
import { loadPlayerSubtitles, type LoadSubtitlesInput } from './controllers/subtitleLoader.ts';
import { mountPlayerControllers, teardownPlayerControllers, type PlayerParityControllers } from './controllers/playerParityIntegration.ts';
import { syncLiveSeekBounds } from './controllers/playerSeek.ts';
import type { NextEpisodeItem } from '@openwebclient/ui-player-chrome/next-episode';
import { syncBanners, syncPlaybackControls, syncQos, syncStatusAndButtons, syncTimeline, syncTrackSelectors, updatePlayerCaption } from './playerViewSync.ts';
import { mergeVideoPlayerState, resetVideoPlayerHost } from './sync/playerLifecycle.ts';
import { queryPlayerElements, renderPlayerMarkup, type PlayerElements } from './template.ts';
export class SbcVideoPlayer extends BaseElement {
  _mounted = false;
  _els: PlayerElements | null = null;
  _driver: PlayerDriverLike | null = null;
  _unbindVideo: (() => void) | null = null;
  _unbindControls: (() => void) | null = null;
  _streamGatewayUrl: string | null = null;
  _hasMediaSource = false;
  _resolvedMediaDurationSec = 0;
  _frameRate = 24;
  _autoplayNext = getPlayerPreferences().autoplayNext;
  _state: PlayerViewState = createInitialPlayerViewState();
  _cues: SubtitleCue[] = [];
  _liveStartPosSec: number | null = null;
  _streamTextTracks: string[] = [];
  _subtitleDiag: SubtitleDiagnostics = DEFAULT_SUBTITLE_DIAGNOSTICS; _subtitleFallbackActive = false;
  _subtitleLoadError: SubtitleLoadError | null = null;
  _subStatusTimer: ReturnType<typeof setTimeout> | null = null;
  _unbindTracks: (() => void) | null = null;
  _skipSegments: SkipSegment[] = []; _skipItemId: string | null = null; _playbackStatusText = '';
  _skippedSegmentKeys: Set<string> = new Set(); _lastSkip: SkipUndoState | null = null; _skipStatusText = '';
  _autoSkipIntros = getPlayerPreferences().skipMode === PLAYER_SKIP_MODE.AUTO;
  _bif: ParsedBif | null = null;
  _bifPreview = createBifThumbPreview();
  _assBridge: LibassSubtitleBridge | null = null;
  _manualCaption = '';
  _qos: QosMetrics | null = null; _errorMessage = ''; _autoplayMuted = false; _autoplayBlocked = false;
  _lastLoadMediaOptions: Record<string, unknown> | null = null; _clearStartupWatchdog: (() => void) | null = null;
  _showQos = false;
  _busyCommand: string | null = null;
  _dismissedUpNextKey: string | null = null;
  _parity: PlayerParityControllers | null = null;
  _pendingNextEpisode: NextEpisodeItem | null = null;
  set playerState(val: Partial<PlayerViewState> | null | undefined) {
    const prevItemId = this._state.item?.id ?? null;
    this._state = mergeVideoPlayerState(this._state, val, { autoplayNext: this._autoplayNext, frameRate: this._frameRate, resolvedDurationSec: this._resolvedMediaDurationSec, streamTextTracks: this._streamTextTracks });
    if ((this._state.item?.id ?? null) !== prevItemId) {
      clearSkipTracking(this); this._skipItemId = this._state.item?.id ?? null;
      this._parity?.setNextEpisodeItem(this._pendingNextEpisode);
      if (!val || !('activeSkipSegment' in val)) this._state = { ...this._state, activeSkipSegment: null };
    }

    if (val && 'subtitleTrack' in val && val.subtitleTrack !== undefined) {
      this._driver?.selectTextTrack(val.subtitleTrack);
      if (val.subtitleTrack === CAPTION_TRACK_MODE.OFF && this._assBridge) { this._assBridge.destroy(); this._assBridge = null; }
    }
    this.updateView();
  }
  get playerState(): PlayerViewState { return this._state; }
  set frameRate(fps: number) {
    const parsed = Number(fps);
    if (Number.isFinite(parsed) && parsed > 0) { this._frameRate = parsed; this._state = { ...this._state, frameRate: parsed }; }
  }
  get frameRate(): number { return this._frameRate; }
  set autoplayNext(enabled: boolean) {
    this._autoplayNext = Boolean(enabled);
    updatePlayerPreferences({ autoplayNext: this._autoplayNext });
    this._state = { ...this._state, autoplayNext: this._autoplayNext };
    this.updateStatusAndButtons();
  }
  get autoplayNext(): boolean { return this._autoplayNext; }
  set activeCaption(text: string | null | undefined) { this._manualCaption = text || ''; this.updateCaption(); }
  set qosMetrics(val: QosMetrics | null | undefined) { this._qos = val || null; this.updateQos(); }
  set assBridge(bridge: LibassSubtitleBridge | null | undefined) {
    if (this._assBridge && this._assBridge !== bridge) this._assBridge.destroy();
    this._assBridge = bridge || null;
  }
  get assBridge(): LibassSubtitleBridge | null { return this._assBridge; }
  set streamGatewayUrl(url: string | null | undefined) { this._streamGatewayUrl = url?.trim() || null; }
  get streamGatewayUrl(): string | null { return this._streamGatewayUrl; }
  set autoSkipIntros(enabled: boolean) {
    this._autoSkipIntros = Boolean(enabled);
    updatePlayerPreferences({ skipMode: this._autoSkipIntros ? PLAYER_SKIP_MODE.AUTO : PLAYER_SKIP_MODE.MANUAL }); this.updateStatusAndButtons();
  }
  get autoSkipIntros(): boolean { return this._autoSkipIntros; }
  get skipMode(): PlayerSkipMode { return this._autoSkipIntros ? PLAYER_SKIP_MODE.AUTO : PLAYER_SKIP_MODE.MANUAL; }
  set skipMode(mode: PlayerSkipMode) { if (isPlayerSkipMode(mode)) this.autoSkipIntros = mode === PLAYER_SKIP_MODE.AUTO; }
  get playbackSpeed(): number { return getPlayerPreferences().playbackSpeed; } set playbackSpeed(rate: number) { setPlayerPlaybackSpeed(this, rate); }
  get playbackRate(): number { return this._state.playbackRate; } set playbackRate(rate: number) { setPlayerPlaybackSpeed(this, rate); }
  get qualityCeiling(): PlayerQualityCeiling { return getPlayerPreferences().qualityCeiling; } set qualityCeiling(ceiling: PlayerQualityCeiling) { setPlayerQualityCeiling(this, ceiling); }
  setPlaybackSpeed(rate: number): number { return setPlayerPlaybackSpeed(this, rate); } setQualityCeiling(ceiling: PlayerQualityCeiling): PlayerQualityCeiling { return setPlayerQualityCeiling(this, ceiling); }
  set busyCommand(val: string | null | undefined) { this._busyCommand = typeof val === 'string' && val.length > 0 ? val : null; this.updateView(); }
  get subtitleDiagnostics(): SubtitleDiagnostics { return this._subtitleDiag; }
  get nextEpisodeItem(): NextEpisodeItem | null { return this._pendingNextEpisode; }
  set nextEpisodeItem(item: NextEpisodeItem | null | undefined) { this._pendingNextEpisode = item ?? null; this._parity?.setNextEpisodeItem(this._pendingNextEpisode); }
  get isTheater(): boolean { return this._parity?.theater.isTheater() ?? false; }
  toggleTheater(): boolean { return this._parity?.theater.toggle() ?? false; }
  toggleShortcutHelp(): boolean { return this._parity?.shortcutOverlay.toggle() ?? false; }

  connectedCallback(): void { this.ensureDom(); this.updateView(); }
  stop(): void { this._busyCommand = null; this._parity?.setNextEpisodeItem(null); resetVideoPlayerHost(this); }
  override disconnectedCallback(): void {
    this.stop();
    teardownPlayerControllers(this);
    super.disconnectedCallback();
  }

  getVideoElement(): HTMLVideoElement | null { this.ensureDom(); return this._els?.video || null; }
  loadMedia(options: LoadPlayerMediaOptions) { return loadPlayerMedia(this, options); }
  loadSubtitleTrack(options: LoadSubtitlesInput): Promise<void> { return loadPlayerSubtitles(this, options).then(() => this.updateView()); }
  loadNetworkUrl(url: string, options: Omit<LoadPlayerMediaOptions, 'streamUrl'> = {}) { return loadPlayerMedia(this, { ...options, streamUrl: url }); }
  ensureDom(): void {
    if (this._mounted) return;
    const root = ensureShadowRoot(this);
    if (!root) return;

    root.innerHTML = renderPlayerMarkup();
    this._els = queryPlayerElements(root);
    mountPlayerControllers(this, this._els);
    this._mounted = true;
  }
  updateTimeline(): void { if (this._els) { syncLiveSeekBounds(this); syncTimeline(this._els, this._state); this._parity?.syncPlayback(); } }
  updateCaption(): void { updatePlayerCaption(this); }
  updateStatusAndButtons(): void { if (this._els) { syncLiveSeekBounds(this); syncStatusAndButtons(this._els, this._state, this._busyCommand, getSkipUiState(this)); syncPlaybackControls(this._els, this._state, this._driver, getPlayerPreferences(), this._playbackStatusText); this._parity?.syncPlayback(); } }
  updateTrackSelectors(): void { if (this._els) syncTrackSelectors(this._els, this._state); }
  updateBanners(): void { if (this._els) syncBanners(this._els, this._state, this._errorMessage, this._busyCommand, this._dismissedUpNextKey === `${this._state.item?.id ?? ''}::${this._state.upNextItem?.id ?? ''}`); }
  updateQos(): void { if (this._els) syncQos(this._els, this._state, this._qos, this._driver, this._showQos); }
  updateView(): void {
    this.ensureDom(); if (!this._els) return;
    this.updateStatusAndButtons(); this.updateTimeline(); this.updateTrackSelectors();

    this.updateCaption(); this.updateBanners(); this.updateQos();
  }
}

declare global { interface HTMLElementTagNameMap { 'sbc-video-player': SbcVideoPlayer; } }

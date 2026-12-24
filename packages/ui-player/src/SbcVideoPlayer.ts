import type { SkipSegment } from '@openwebclient/backend-contract/types';
import type { ParsedBif } from '@openwebclient/media-core/bifParser';
import type { LibassSubtitleBridge } from '@openwebclient/media-core/jellyfin/assRendererBridge';
import type { QosMetrics, SubtitleCue } from '@openwebclient/media-core/types';
import { BaseElement, emitComponentEvent, ensureShadowRoot } from '@openwebclient/ui-kit/dom-utils';
import { createBifThumbPreview } from './bifThumbPreview.ts';
import { bindControlEvents } from './bindControlEvents.ts';
import { bindVideoEvents } from './bindVideoEvents.ts';
import {
  DEFAULT_PLAYER_STATE,
  DEFAULT_SUBTITLE_DIAGNOSTICS,
  readStoredAutoplayNext,
  writeStoredAutoplayNext,
  type PlayerViewState,
  type SubtitleDiagnostics,
} from './constants.ts';
import { loadPlayerMedia, type LoadPlayerMediaOptions } from './loadMediaController.ts';
import { syncLiveSeekBounds } from './playerSeek.ts';
import {
  scheduleSubtitleUnavailableReset,
  syncBanners,
  syncCaption,
  syncQos,
  syncStatusAndButtons,
  syncTimeline,
  syncTrackSelectors,
  type PlayerDriverLike,
} from './playerViewSync.ts';
import {
  queryPlayerElements,
  renderPlayerMarkup,
  type PlayerElements,
} from './template.ts';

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
  _autoplayNext = readStoredAutoplayNext();
  _state: PlayerViewState = { ...DEFAULT_PLAYER_STATE, autoplayNext: readStoredAutoplayNext() };
  _cues: SubtitleCue[] = [];
  _liveStartPosSec: number | null = null;
  _streamTextTracks: string[] = [];
  _subtitleDiag: SubtitleDiagnostics = DEFAULT_SUBTITLE_DIAGNOSTICS;
  _subtitleLoadError: { kind: 'fetch-error' | 'parse-error' | 'render-error'; message: string } | null = null;
  _subStatusTimer: ReturnType<typeof setTimeout> | null = null;
  _unbindTracks: (() => void) | null = null;
  _skipSegments: SkipSegment[] = [];
  _autoSkipIntros = false;
  _bif: ParsedBif | null = null;
  _bifPreview = createBifThumbPreview();
  _assBridge: LibassSubtitleBridge | null = null;
  _manualCaption = '';
  _qos: QosMetrics | null = null;
  _errorMessage = '';
  _showQos = false;

  set playerState(val: Partial<PlayerViewState> | null | undefined) {
    const merged: PlayerViewState = {
      ...this._state,
      ...(val || {}),
      autoplayNext: val && 'autoplayNext' in val ? Boolean(val.autoplayNext) : this._autoplayNext,
      frameRate: val?.frameRate ?? this._frameRate,
    };

    if (this._resolvedMediaDurationSec > 0 && !merged.isLive) {
      merged.durationSec = this._resolvedMediaDurationSec;
    }

    if (this._streamTextTracks.length > 0) {
      merged.subtitleTracks = Array.from(new Set(['off', ...this._streamTextTracks, ...merged.subtitleTracks]));
    }

    this._state = merged;
    if (val && 'subtitleTrack' in val && val.subtitleTrack !== undefined) {
      this._driver?.selectTextTrack(val.subtitleTrack);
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
    writeStoredAutoplayNext(this._autoplayNext);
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

  set autoSkipIntros(enabled: boolean) { this._autoSkipIntros = Boolean(enabled); }
  get autoSkipIntros(): boolean { return this._autoSkipIntros; }
  get subtitleDiagnostics(): SubtitleDiagnostics { return this._subtitleDiag; }

  connectedCallback(): void { this.ensureDom(); this.updateView(); }

  stop(): void {
    if (this._subStatusTimer) {
      clearTimeout(this._subStatusTimer);
      this._subStatusTimer = null;
    }
    this._bifPreview.revoke();
    this._assBridge?.destroy();
    this._assBridge = null;
    this._unbindTracks?.();
    this._unbindTracks = null;

    this._cues = [];
    this._hasMediaSource = false;
    this._resolvedMediaDurationSec = 0;
    this._liveStartPosSec = null;

    this._streamTextTracks = [];
    this._subtitleLoadError = null;
    this._subtitleDiag = DEFAULT_SUBTITLE_DIAGNOSTICS;
    this._skipSegments = [];

    this._state = {
      ...this._state,
      status: 'idle',
      positionSec: 0,
      durationSec: 0,
      audioTracks: [],
      subtitleTracks: ['off'],
      subtitleTrack: 'off',
      loadingState: 'idle',
      seekableStartSec: null,
    };

    if (this._els?.video) {
      const video = this._els.video as HTMLVideoElement;
      try {
        video.pause?.();
        video.removeAttribute?.('src');
        if ('src' in video) video.src = '';
        video.load?.();
      } catch {
        // Ignore teardown errors on synthetic DOM video mocks
      }
    }

    if (this._els?.scrubPreview) {
      this._els.scrubPreview.style.display = 'none';
    }
    if (this._els?.scrubThumb) {
      this._els.scrubThumb.hidden = true;
      this._els.scrubThumb.style.display = 'none';
      this._els.scrubThumb.removeAttribute?.('src');
    }

    if (this._driver) {
      this._driver.destroy();
      this._driver = null;
    }
  }

  override disconnectedCallback(): void {
    this.stop();
    this._unbindVideo?.();
    this._unbindVideo = null;

    this._unbindControls?.();
    this._unbindControls = null;
    this._els = null;
    this._mounted = false;
    super.disconnectedCallback();
  }

  getVideoElement(): HTMLVideoElement | null { this.ensureDom(); return this._els?.video || null; }
  loadMedia(options: LoadPlayerMediaOptions) { return loadPlayerMedia(this, options); }
  loadNetworkUrl(url: string, options: Omit<LoadPlayerMediaOptions, 'streamUrl'> = {}) { return loadPlayerMedia(this, { ...options, streamUrl: url }); }

  ensureDom(): void {
    if (this._mounted) return;
    const root = ensureShadowRoot(this);
    if (!root) return;

    root.innerHTML = renderPlayerMarkup();
    this._els = queryPlayerElements(root);
    this._unbindVideo = bindVideoEvents({ host: this, video: this._els.video });
    this._unbindControls = bindControlEvents({ host: this, els: this._els });
    this._mounted = true;
  }

  updateTimeline(): void { if (this._els) { syncLiveSeekBounds(this); syncTimeline(this._els, this._state); } }

  updateCaption(): void {
    this._assBridge?.syncTime(this._state.positionSec);
    if (!this._els) return;

    const prev = this._subtitleDiag;
    const next = syncCaption(this._els, this._state, this._manualCaption, this._cues, {
      liveStartPosSec: this._liveStartPosSec, streamTextTracks: this._streamTextTracks,
      subtitleLoadError: this._subtitleLoadError, hasAssBridge: Boolean(this._assBridge),
    });

    this._subtitleDiag = next;
    scheduleSubtitleUnavailableReset(this, next);
    if (prev.status !== next.status || prev.track !== next.track || prev.message !== next.message) {
      emitComponentEvent(this, 'sbc-subtitle-status', { ...next });
    }
  }

  updateStatusAndButtons(): void { if (this._els) { syncLiveSeekBounds(this); syncStatusAndButtons(this._els, this._state); } }
  updateTrackSelectors(): void { if (this._els) syncTrackSelectors(this._els, this._state); }
  updateBanners(): void { if (this._els) syncBanners(this._els, this._state, this._errorMessage); }
  updateQos(): void { if (this._els) syncQos(this._els, this._state, this._qos, this._driver, this._showQos); }

  updateView(): void {
    this.ensureDom();
    if (!this._els) return;

    this.updateStatusAndButtons();
    this.updateTimeline();
    this.updateTrackSelectors();

    this.updateCaption();
    this.updateBanners();
    this.updateQos();
  }
}

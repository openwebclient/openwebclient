import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CAPTION_TRACK_MODE,
  CAPTION_TRACK_MODES,
  isCaptionTrackMode,
  isLoadingState,
  isPlayerQualityCeiling,
  isPlayerSkipMode,
  isSkipSegmentKind,
  isSkipTrigger,
  isSubtitleLoadErrorKind,
  isSubtitleSourceKind,
  isSubtitleStatusKind,
  LOADING_STATE,
  LOADING_STATES,
  PLAYER_QUALITY_CEILING,
  PLAYER_QUALITY_CEILINGS,
  PLAYER_SKIP_MODE,
  PLAYER_SKIP_MODES,
  SKIP_SEGMENT_KIND,
  SKIP_SEGMENT_KINDS,
  SKIP_TRIGGER,
  SKIP_TRIGGERS,
  SUBTITLE_LOAD_ERROR_KIND,
  SUBTITLE_LOAD_ERROR_KINDS,
  SUBTITLE_SOURCE_KIND,
  SUBTITLE_SOURCE_KINDS,
  SUBTITLE_STATUS_KIND,
  SUBTITLE_STATUS_KINDS,
} from '#player/playerEnums';

describe('playerEnums', () => {
  it('freezes all enum objects and ordered value arrays', () => {
    for (const obj of [
      CAPTION_TRACK_MODE, LOADING_STATE, PLAYER_SKIP_MODE, SKIP_TRIGGER, PLAYER_QUALITY_CEILING,
      SKIP_SEGMENT_KIND, SUBTITLE_LOAD_ERROR_KIND, SUBTITLE_STATUS_KIND, SUBTITLE_SOURCE_KIND,
    ]) {
      assert.equal(Object.isFrozen(obj), true);
    }
    for (const arr of [
      CAPTION_TRACK_MODES, LOADING_STATES, PLAYER_SKIP_MODES, SKIP_TRIGGERS, PLAYER_QUALITY_CEILINGS,
      SKIP_SEGMENT_KINDS, SUBTITLE_LOAD_ERROR_KINDS, SUBTITLE_STATUS_KINDS, SUBTITLE_SOURCE_KINDS,
    ]) {
      assert.equal(Object.isFrozen(arr), true);
    }
  });

  it('validates canonical values and rejects unknown inputs via runtime guards', () => {
    assert.equal(isCaptionTrackMode('off'), true);
    assert.equal(isCaptionTrackMode('en-US'), false);
    assert.equal(isLoadingState('loading'), true);
    assert.equal(isLoadingState('invalid'), false);
    assert.equal(isPlayerSkipMode('auto'), true);
    assert.equal(isSkipTrigger('manual'), true);
    assert.equal(isSkipTrigger('other'), false);
    assert.equal(isPlayerQualityCeiling('1080p'), true);
    assert.equal(isPlayerQualityCeiling('4k'), false);
    assert.equal(isSkipSegmentKind('intro'), true);
    assert.equal(isSkipSegmentKind('ad'), false);
    assert.equal(isSubtitleLoadErrorKind('parse-error'), true);
    assert.equal(isSubtitleLoadErrorKind('off'), false);
    assert.equal(isSubtitleStatusKind('active-ass'), true);
    assert.equal(isSubtitleStatusKind('unknown'), false);
    assert.equal(isSubtitleSourceKind('sidecar-vtt'), true);
    assert.equal(isSubtitleSourceKind(42), false);
  });
});

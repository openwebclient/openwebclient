import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  END_SLATE_ACTION,
  END_SLATE_ACTIONS,
  EPISODE_DRAWER_CLOSE_REASON,
  EPISODE_DRAWER_CLOSE_REASONS,
  isEndSlateAction,
  isEpisodeDrawerCloseReason,
  isLiveEventPhase,
  isNextEpisodeAction,
  isNextEpisodeTriggerSource,
  isSourceLauncherFormat,
  LIVE_EVENT_PHASE,
  LIVE_EVENT_PHASES,
  NEXT_EPISODE_ACTION,
  NEXT_EPISODE_ACTIONS,
  NEXT_EPISODE_TRIGGER_SOURCE,
  NEXT_EPISODE_TRIGGER_SOURCES,
  SOURCE_LAUNCHER_FORMAT,
  SOURCE_LAUNCHER_FORMATS,
} from '#src/playerChromeEnums';

describe('playerChromeEnums', () => {
  it('freezes all enum objects and ordered value arrays', () => {
    for (const obj of [
      EPISODE_DRAWER_CLOSE_REASON,
      NEXT_EPISODE_TRIGGER_SOURCE,
      LIVE_EVENT_PHASE,
      SOURCE_LAUNCHER_FORMAT,
      END_SLATE_ACTION,
      NEXT_EPISODE_ACTION,
    ]) {
      assert.equal(Object.isFrozen(obj), true);
    }
    for (const arr of [
      EPISODE_DRAWER_CLOSE_REASONS,
      NEXT_EPISODE_TRIGGER_SOURCES,
      LIVE_EVENT_PHASES,
      SOURCE_LAUNCHER_FORMATS,
      END_SLATE_ACTIONS,
      NEXT_EPISODE_ACTIONS,
    ]) {
      assert.equal(Object.isFrozen(arr), true);
    }
  });

  it('validates canonical values and rejects unknown inputs via runtime guards', () => {
    assert.equal(isEpisodeDrawerCloseReason('escape'), true);
    assert.equal(isEpisodeDrawerCloseReason('other'), false);
    assert.equal(isNextEpisodeTriggerSource('outro-skip'), true);
    assert.equal(isNextEpisodeTriggerSource('manual'), false);
    assert.equal(isLiveEventPhase('upcoming'), true);
    assert.equal(isLiveEventPhase('paused'), false);
    assert.equal(isSourceLauncherFormat('hls'), true);
    assert.equal(isSourceLauncherFormat('mkv'), false);
    assert.equal(isEndSlateAction('play-next'), true);
    assert.equal(isEndSlateAction('skip'), false);
    assert.equal(isNextEpisodeAction('cancel'), true);
    assert.equal(isNextEpisodeAction(null), false);
  });
});

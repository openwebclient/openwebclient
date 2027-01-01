import type { PlayerViewState } from '../constants.ts';
import { DEFAULT_AUDIO_TRACK_LABEL } from '../playerLabels.ts';
import type { PlayerElements } from '../template.ts';

export const syncSelectOptions = (
  selectEl: HTMLSelectElement | null | undefined,
  list: ReadonlyArray<string>,
  selected: string,
  prefix: string,
): void => {
  if (!selectEl) return;

  const signature = list.join('|');
  if (selectEl.getAttribute('data-sig') !== signature) {
    selectEl.setAttribute('data-sig', signature);
    selectEl.innerHTML = '';
    if (typeof document !== 'undefined') {
      for (const value of list) {
        const opt = document.createElement('option');
        opt.value = value;
        opt.textContent = `${prefix}: ${value}`;
        selectEl.appendChild(opt);
      }
    }
  }

  selectEl.value = selected;
};

export const syncTrackSelectors = (els: PlayerElements, state: PlayerViewState): void => {
  const audioList = state.audioTracks && state.audioTracks.length > 0 ? state.audioTracks : [DEFAULT_AUDIO_TRACK_LABEL];
  const subList = state.subtitleTracks && state.subtitleTracks.length > 0 ? state.subtitleTracks : ['off'];
  const selectedAudio = audioList.includes(state.audioTrack) ? state.audioTrack : (audioList[0] ?? DEFAULT_AUDIO_TRACK_LABEL);
  const selectedSub = subList.includes(state.subtitleTrack) ? state.subtitleTrack : 'off';

  syncSelectOptions(els.selAudio, audioList, selectedAudio, 'Audio');
  syncSelectOptions(els.selSub, subList, selectedSub, 'CC');

  const audioLocked = audioList.length <= 1;
  els.selAudio.disabled = audioLocked;
  els.selAudio.setAttribute?.('aria-disabled', audioLocked ? 'true' : 'false');
  els.selAudio.title = audioLocked ? 'Single audio track available' : 'Audio Track';

  const subLocked = subList.length <= 1 && subList[0] === 'off';
  els.selSub.disabled = subLocked;
  els.selSub.setAttribute?.('aria-disabled', subLocked ? 'true' : 'false');
  els.selSub.title = subLocked ? 'No subtitle tracks available for this stream' : 'Subtitles / Captions (C)';
};

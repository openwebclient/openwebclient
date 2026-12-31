import { HERO_ICONS } from './heroStyles.ts';

/** Text/button state mirrored into an already-rendered `SbcHero` while an ambient preview keeps playing. */
export interface HeroDomPatchInput {
  readonly root: ShadowRoot;
  readonly kind: string;
  readonly rating: string;
  readonly year: number | string | null | undefined;
  readonly dur: string;
  readonly title: string;
  readonly synopsis: string;
  readonly busy: 'play' | 'watchlist' | null;
  readonly playCtaLabel: string;
  readonly listed: boolean;
  readonly muted: boolean;
}

const syncHeroButtons = (input: HeroDomPatchInput): void => {
  const { root, busy, playCtaLabel, listed, muted } = input;
  const playBtn = root.querySelector('button[data-action="play"]');

  if (playBtn) {
    if (busy === 'play') {
      playBtn.setAttribute('aria-disabled', 'true');
      playBtn.setAttribute('aria-busy', 'true');
    } else {
      playBtn.removeAttribute('aria-disabled');
      playBtn.removeAttribute('aria-busy');
    }

    const playLabel = busy === 'play' ? 'Loading…' : playCtaLabel;
    playBtn.textContent = playLabel;
    const playSpan = playBtn.querySelector('span');
    if (playSpan) playSpan.textContent = playLabel;
  }

  const wlBtn = root.querySelector('button[data-action="watchlist"]');
  if (wlBtn) {
    wlBtn.setAttribute('aria-pressed', listed ? 'true' : 'false');

    if (busy === 'watchlist') {
      wlBtn.setAttribute('aria-disabled', 'true');
      wlBtn.setAttribute('aria-busy', 'true');
    } else {
      wlBtn.removeAttribute('aria-disabled');
      wlBtn.removeAttribute('aria-busy');
    }

    const wlLabel = busy === 'watchlist' ? 'Updating…' : listed ? 'Remove from List' : 'Add to List';
    wlBtn.innerHTML = `${listed ? '✓' : HERO_ICONS.plus}<span>${wlLabel}</span>`;
    wlBtn.textContent = wlLabel;
  }

  const muteBtn = root.querySelector('[data-preview-mute]');
  if (muteBtn) {
    const muteLabel = muted ? 'Muted' : 'Sound';
    muteBtn.setAttribute('aria-label', muted ? 'Unmute preview' : 'Mute preview');
    muteBtn.innerHTML = `${muted ? HERO_ICONS.volOff : HERO_ICONS.volOn}<span>${muteLabel}</span>`;
    muteBtn.textContent = muteLabel;
  }
};

/** Patches `SbcHero` text/button state in place so an active ambient `<video>` keeps playing smoothly. */
export const patchHeroDomInPlace = (input: HeroDomPatchInput): boolean => {
  const { root, kind, rating, year, dur, title, synopsis, muted } = input;
  const existingVideo = root.querySelector('video.hero-video');
  if (!existingVideo) return false;

  if ('muted' in existingVideo) Reflect.set(existingVideo, 'muted', muted);
  existingVideo.toggleAttribute?.('muted', muted);

  const kindEl = root.querySelector('.kind-pill');
  if (kindEl) kindEl.textContent = kind;

  const metaEl = root.querySelector('.meta');
  if (metaEl) metaEl.textContent = `${rating || 'NR'} · ${year || ''}${dur}`;

  const titleEl = root.querySelector('.hero-body h2');
  if (titleEl) titleEl.textContent = title;

  const synEl = root.querySelector('.hero-body p');
  if (synEl) synEl.textContent = synopsis;

  syncHeroButtons(input);
  return true;
};

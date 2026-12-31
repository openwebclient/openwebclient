import { STORAGE_KEYS } from '@openwebclient/primitives/storage-keys';
import { PLAYER_CHROME_KEY } from '../playerChromeProtocol.ts';
import {
  isKeyboardEventLike,
  isObjectLike,
  readElementValue,
  writeElementValue,
} from '@openwebclient/ui-kit/dom-utils';
import {
  SAMPLE_SOURCE_PRESETS,
  formatFileSize,
  renderLocalPlaylistHtml,
  renderSourceLauncherMarkup,
  type LocalMediaEntry,
  type SourceLauncherPreset,
} from './sourceLauncherMarkup.ts';

export {
  SAMPLE_SOURCE_PRESETS,
  formatFileSize,
  renderLocalPlaylistHtml,
  renderSourceLauncherMarkup,
  type LocalMediaEntry,
  type SourceLauncherPreset,
};
export const STREAM_GATEWAY_KEY = STORAGE_KEYS.STREAM_GATEWAY;
export const isSubtitleFileName = (name: string): boolean => {
  return /\.(?:vtt|srt|ass|ssa)$/i.test(name);
};

/** Splits dropped/picked files into media queue entries and optional sidecar subtitle text. */
export const parseLauncherFiles = async (
  files: Iterable<File> | FileList,
  pendingSub: { name: string; text: string } | null,
): Promise<{ addedMedia: LocalMediaEntry[]; pendingSubtitle: { name: string; text: string } | null }> => {
  const addedMedia: LocalMediaEntry[] = [];
  let nextSub = pendingSub;

  for (const file of Array.from(files)) {
    if (isSubtitleFileName(file.name)) {
      nextSub = { name: file.name, text: await file.text() };
      continue;
    }
    addedMedia.push({
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      sizeBytes: file.size,
      objectUrl: URL.createObjectURL(file),
      mimeType: file.type || 'video/mp4',
    });
  }

  const first = addedMedia[0];
  if (first && nextSub) { first.subtitleName = nextSub.name; first.subtitleText = nextSub.text; }
  return { addedMedia, pendingSubtitle: nextSub };
};

export const readStoredGatewayUrl = (): string => {
  try {
    return typeof localStorage !== 'undefined'
      ? localStorage.getItem(STREAM_GATEWAY_KEY)?.trim() || ''
      : '';
  } catch {
    return '';
  }
};

export const writeStoredGatewayUrl = (url: string): void => {
  try {
    if (typeof localStorage === 'undefined') return;
    const trimmed = url.trim();
    if (trimmed) localStorage.setItem(STREAM_GATEWAY_KEY, trimmed);
    else localStorage.removeItem(STREAM_GATEWAY_KEY);
  } catch (err) {
    if (!err) return;
  }
};

/** Callbacks wired by `bindSourceLauncherEvents` inside `SbcSourceLauncher`. */
export interface SourceLauncherEventCallbacks {
  onAddFiles: (files: FileList | null | undefined) => void;
  onGatewayChange: (url: string) => void;
  onPlayNetwork: (url: string, format: string, subtitlesUrl: string) => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onClearQueue: () => void;
}

const hasFilesProp = (v: unknown): v is { files?: FileList | null } => isObjectLike(v) && 'files' in v;

const readDroppedFiles = (ev: Event): FileList | null | undefined =>
  'dataTransfer' in ev && hasFilesProp(ev.dataTransfer) ? ev.dataTransfer.files : undefined;

export const bindSourceLauncherEvents = (root: ShadowRoot, cb: SourceLauncherEventCallbacks): void => {
  const fileInput = root.querySelector('#file-input');
  const dropzone = root.querySelector('#dropzone');
  const form = root.querySelector('#source-url-form');
  const urlInput = root.querySelector('#source-url-input');

  const formatSel = root.querySelector('#source-format');
  const subInput = root.querySelector('#source-sub-input');
  const gwInput = root.querySelector('#gateway-url-input');

  const triggerPick = (): void => {
    const clickFn: unknown = fileInput ? Reflect.get(fileInput, 'click') : null;
    if (typeof clickFn === 'function') Reflect.apply(clickFn, fileInput, []);
  };
  root.querySelector('#btn-pick-files')?.addEventListener('click', triggerPick);
  dropzone?.addEventListener('click', triggerPick);
  dropzone?.addEventListener('keydown', (e: Event) => {
    if (isKeyboardEventLike(e) && (e.key === PLAYER_CHROME_KEY.ENTER || e.key === PLAYER_CHROME_KEY.SPACE)) { e.preventDefault?.(); triggerPick(); }
  });

  dropzone?.addEventListener('dragover', (e: Event) => { e.preventDefault(); dropzone.classList.add('drag-over'); });
  dropzone?.addEventListener('dragleave', () => dropzone.classList.remove('drag-over'));
  dropzone?.addEventListener('drop', (e: Event) => {
    e.preventDefault();
    dropzone.classList.remove('drag-over');
    cb.onAddFiles(readDroppedFiles(e));
  });

  fileInput?.addEventListener('change', () => {
    cb.onAddFiles(hasFilesProp(fileInput) ? fileInput.files : undefined);
    writeElementValue(fileInput, '');
  });

  gwInput?.addEventListener('change', () => cb.onGatewayChange(readElementValue(gwInput).trim()));
  form?.addEventListener('submit', (e: Event) => {
    e.preventDefault();
    if (gwInput) cb.onGatewayChange(readElementValue(gwInput).trim());
    cb.onPlayNetwork(readElementValue(urlInput), readElementValue(formatSel, 'auto'), readElementValue(subInput));
  });

  root.querySelector('#btn-prev-track')?.addEventListener('click', cb.onPrevTrack);
  root.querySelector('#btn-next-track')?.addEventListener('click', cb.onNextTrack);
  root.querySelector('#btn-clear-queue')?.addEventListener('click', cb.onClearQueue);

  root.querySelectorAll('button[data-preset-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = SAMPLE_SOURCE_PRESETS.find((p) => p.id === btn.getAttribute('data-preset-id'));
      if (!preset) return;
      writeElementValue(urlInput, preset.streamUrl);
      writeElementValue(formatSel, preset.format);
      cb.onPlayNetwork(preset.streamUrl, preset.format, '');
    });
  });
};

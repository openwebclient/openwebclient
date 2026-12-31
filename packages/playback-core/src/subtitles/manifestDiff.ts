/** Diff result between two subtitle track manifests. */
export interface SubtitleTrackManifestDiff {
  readonly added: ReadonlyArray<string>;
  readonly removed: ReadonlyArray<string>;
  readonly unchanged: ReadonlyArray<string>;
  readonly hasChanges: boolean;
}

/** Computes added, removed, and unchanged subtitle track identifiers between two manifests. */
export const diffSubtitleTrackManifest = (
  previousTracks: ReadonlyArray<string>,
  nextTracks: ReadonlyArray<string>,
): SubtitleTrackManifestDiff => {
  const clean = (list: ReadonlyArray<string>): string[] =>
    Array.from(new Set(list.map((t) => t.trim()).filter((t) => t && t !== 'off')));
  const prev = clean(previousTracks);
  const next = clean(nextTracks);

  const prevSet = new Set(prev);
  const nextSet = new Set(next);

  const added = next.filter((id) => !prevSet.has(id));
  const removed = prev.filter((id) => !nextSet.has(id));
  const unchanged = next.filter((id) => prevSet.has(id));
  return Object.freeze({ added, removed, unchanged, hasChanges: added.length > 0 || removed.length > 0 });
};

/** Formats playback duration in seconds as `MM:SS` or `H:MM:SS` (`00:00` for invalid inputs). */
export const formatTimecode = (seconds: number): string => {
  const num = Number(seconds);
  const safe = Number.isFinite(num) ? Math.max(0, Math.floor(num)) : 0;

  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
};

/** Catalog card item rendered inside a virtualized `SbcRecyclerRail` window. */
export interface RecyclerRailItem {
  id: string;
  title: string;
  kind?: string;
  rating?: string;
  year?: number | null;
  durationLabel?: string;
  posterUrl?: string;
  backdropUrl?: string;
  [key: string]: unknown;
}

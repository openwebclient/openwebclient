/** Command payload emitted by `sbc-video-player` transport controls in the workbench. */
export interface WorkbenchPlayerActionDetail {
  command?: string;
  subtitleTrack?: string;
  audioTrack?: string;
  rate?: number;
}

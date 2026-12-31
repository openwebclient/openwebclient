/** Sample ASS/SSA anime typesetting script demonstrating styled dialogue and `\an8` positioning. */
export const SAMPLE_ASS_SUBTITLE_TRACK = [
  '[Script Info]',
  'ScriptType: v4.00+',
  'PlayResX: 1920',
  'PlayResY: 1080',
  '[V4+ Styles]',
  'Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, Bold, Alignment',
  'Style: Default,DejaVu Sans,58,&H00FFFFFF,&H00000000,0,2',
  'Style: Sign,DejaVu Sans,48,&H0038BDF8,&H000F172A,1,8',
  '[Events]',
  'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  'Dialogue: 0,0:00:01.00,0:00:05.00,Sign,,0,0,0,,{\\an8}ORBITAL STATION — SECTOR 7',
  'Dialogue: 0,0:00:05.50,0:00:10.00,Default,,0,0,0,,All telemetry links are nominal.',
].join('\n');

/** Public DASH/HLS reference stream descriptor bundled with a sample ASS track. */
export interface PublicDemoStream {
  readonly id: string;
  readonly title: string;
  readonly format: 'dash' | 'hls';
  readonly manifestUrl: string;
  readonly sampleAssTrack: string;
}

/** Public Creative Commons / Google Shaka reference streams for live playback demos. */
export const PUBLIC_SHAKA_DEMO_STREAMS: ReadonlyArray<PublicDemoStream> = Object.freeze([
  Object.freeze({
    id: 'angel-one-dash',
    title: 'Angel One (Multi-Audio / Multi-Sub DASH)',
    format: 'dash',
    manifestUrl: 'https://storage.googleapis.com/shaka-demo-assets/angel-one/dash.mpd',
    sampleAssTrack: SAMPLE_ASS_SUBTITLE_TRACK,
  }),
  Object.freeze({
    id: 'angel-one-hls',
    title: 'Angel One (HLS)',
    format: 'hls',
    manifestUrl: 'https://storage.googleapis.com/shaka-demo-assets/angel-one-hls/hls.m3u8',
    sampleAssTrack: SAMPLE_ASS_SUBTITLE_TRACK,
  }),
]);

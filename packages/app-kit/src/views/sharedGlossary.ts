/** Glossary entry descriptor compatible with `<sbc-glossary-panel>` and `<sbc-glossary-term>`. */
export interface SharedGlossaryEntry {
  readonly term: string;
  readonly category: string;
  readonly formalExpansion: string;
  readonly definition: string;
  readonly aliases?: readonly string[];
}

/** Canonical OpenClient glossary dictionary mapping term keys to definitions. */
export type SharedGlossaryDictionary = Readonly<Record<string, SharedGlossaryEntry>>;

const g = (
  term: string,
  category: string,
  formalExpansion: string,
  definition: string,
  aliases?: readonly string[],
): SharedGlossaryEntry =>
  Object.freeze({ term, category, formalExpansion, definition, ...(aliases ? { aliases } : {}) });

/** Single-source canonical glossary dictionary shared across OpenClient workbench and composer apps. */
export const OPENCLIENT_GLOSSARY: SharedGlossaryDictionary = Object.freeze({
  lrud: g('LRUD', 'Input', 'Left · Right · Up · Down', 'Directional-pad spatial focus navigation used on 10-foot Smart TV remotes and game consoles.'),
  'eme-cdm': g('EME / CDM', 'Media Security', 'Encrypted Media Extensions / Content Decryption Module', 'Browser standards that decrypt protected Widevine, PlayReady, or FairPlay streams without plugins.', ['EME', 'CDM']),
  mse: g('MSE', 'Playback', 'Media Source Extensions', 'Browser API allowing JavaScript players like Shaka Player to feed adaptive DASH/HLS video segments into a native <video> element.'),
  'strict-binding': g('Strict Binding', 'Display Matrix', 'Container-Locked Display Matrix Mode', 'Automatic RFC-005 layout mode that binds UI chrome, columns, and hit targets strictly to live container dimensions and locks manual inspector overrides until turned off.'),
  'shadow-dom': g('Shadow DOM', 'Web Components', 'Encapsulated Component DOM Tree', 'Native browser DOM encapsulation that isolates component styles and markup while inheriting --sbc-* CSS custom properties across light and dark themes.'),
  'zero-fouc': g('Zero-FOUC', 'Rendering', 'Zero Flash of Unstyled Content', 'Resolves saved dark or light theme polarity before first paint so pages never flicker between themes on load.'),
  abac: g('ABAC', 'Security', 'Attribute-Based Access Control', 'Evaluates caller attributes, device posture, and resource tags to allow or deny playback and admin actions.'),
  sdui: g('SDUI', 'Architecture', 'Server-Driven User Interface', 'Renders screen layouts from versioned backend JSON schemas so UI updates ship without waiting for TV app-store reviews.'),
  hls: g('HLS', 'Streaming', 'HTTP Live Streaming', 'Adaptive bitrate streaming protocol using .m3u8 playlists to deliver live and VOD media across browsers, Apple devices, and Smart TVs.'),
  dash: g('DASH', 'Streaming', 'Dynamic Adaptive Streaming over HTTP', 'MPEG-DASH adaptive streaming standard using .mpd manifests for multi-bitrate playback and multi-DRM delivery.'),
  rtl: g('RTL', 'Typography', 'Right-to-Left Layout', 'Reading and layout direction used for Japanese manga, Arabic, and Hebrew interfaces via CSS logical properties.'),
  ltr: g('LTR', 'Typography', 'Left-to-Right Layout', 'Standard Western reading and layout direction for comics, subtitles, and desktop/TV navigation.'),
  iptv: g('IPTV', 'Broadcast', 'Internet Protocol Television', 'Live television streams delivered over IP networks via public or private .m3u/.m3u8 channel playlists.'),
  webvtt: g('WebVTT', 'Accessibility', 'Web Video Text Tracks', 'W3C standard format for timed closed captions, subtitles, and chapter cues rendered natively by HTML5 video players.'),
});

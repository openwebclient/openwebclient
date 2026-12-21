import type { GlossaryDictionary, GlossaryEntry } from '../src/index.ts';

const g = (term: string, category: string, definition: string): GlossaryEntry =>
  Object.freeze({ term, category, definition });

/** Single-source canonical glossary dictionary synced to `<sbc-glossary-term>` tooltips across the Workbench. */
export const WORKBENCH_GLOSSARY: GlossaryDictionary = Object.freeze({
  lrud: g('LRUD', 'Input', 'Left, Right, Up, Down directional-pad spatial focus navigation used on 10-foot Smart TV remotes and game consoles.'),
  'eme-cdm': g('EME / CDM', 'Media Security', 'Encrypted Media Extensions and Content Decryption Module — browser standards that decrypt protected Widevine, PlayReady, or FairPlay streams without plugins.'),
  mse: g('MSE', 'Playback', 'Media Source Extensions — browser API allowing JavaScript players like Shaka Player to feed adaptive DASH/HLS video segments into a native <video> element.'),
  'strict-binding': g('Strict Binding', 'Display Matrix', 'Automatic RFC-005 layout mode that binds UI chrome, columns, and hit targets strictly to live container dimensions and locks manual inspector overrides until turned off.'),
  'shadow-dom': g('Shadow DOM', 'Web Components', 'Native browser DOM encapsulation that isolates component styles and markup while inheriting --sbc-* CSS custom properties across light and dark themes.'),
  'zero-fouc': g('Zero-FOUC', 'Rendering', 'Zero Flash of Unstyled Content — resolves saved dark or light theme polarity before first paint so pages never flicker between themes on load.'),
  abac: g('ABAC', 'Security', 'Attribute-Based Access Control — evaluates caller attributes, device posture, and resource tags to allow or deny playback and admin actions.'),
  sdui: g('SDUI', 'Architecture', 'Server-Driven UI — renders screen layouts from versioned backend JSON schemas so UI updates ship without waiting for TV app-store reviews.'),
});

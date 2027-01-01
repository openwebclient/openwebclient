import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseSubtitles } from '#media-parsers/subtitleParser';
import {
  applySubtitleOffset,
  normalizeSubtitleCues,
  selectPreferredAudioTrack,
  selectPreferredSubtitleTrack,
} from '#media-parsers/subtitlePolicy';

describe('subtitlePolicy 10-case golden suite', () => {
  it('1-3: handles UTF-8 BOM, CRLF/CR line endings, and multi-line cues', () => {
    const vtt = '\uFEFFWEBVTT\r\n\r\n00:01.000 --> 00:03.000\r\nLine A\r\nLine B';
    const srt = '\uFEFF1\r00:00:02,000 --> 00:00:04,500\rFirst\rSecond';
    const vttCues = normalizeSubtitleCues(parseSubtitles(vtt));
    const srtCues = normalizeSubtitleCues(parseSubtitles(srt));
    assert.equal(vttCues[0]?.text, 'Line A\nLine B');
    assert.equal(srtCues[0]?.text, 'First\nSecond');
  });

  it('4: preserves RTL Arabic and Hebrew lines with bidi isolates', () => {
    const cues = normalizeSubtitleCues([
      { id: 'ar', startSec: 1, endSec: 3, text: 'مرحبا بالعالم!' },
      { id: 'he', startSec: 4, endSec: 6, text: 'שלום עולם!' },
    ]);
    assert.equal(cues[0]?.text, '\u2067مرحبا بالعالم!\u2069');
    assert.equal(cues[1]?.text, '\u2067שלום עולם!\u2069');
  });

  it('5: preserves distinct overlapping cues and deduplicates exact duplicates', () => {
    const cues = normalizeSubtitleCues([
      { id: 'b', startSec: 5, endSec: 8, text: 'Second' },
      { id: 'a1', startSec: 1, endSec: 4, text: 'Speaker 1' },
      { id: 'a2', startSec: 2, endSec: 5, text: 'Speaker 2' },
      { id: 'a1-dup', startSec: 1, endSec: 4, text: 'Speaker 1' },
    ]);
    assert.deepEqual(cues.map((c) => c.id), ['a1', 'a2', 'b']);
  });

  it('6-7: strips ASS override tags ({\\an8}/styling) and sanitizes HTML/CSS/script tags', () => {
    const ass = [
      '[Script Info]',
      '[Events]',
      'Format: Start, End, Text',
      'Dialogue: 0:00:01.00, 0:00:04.00, {\\an8\\fs24}Top\\NLine',
    ].join('\n');
    const assCues = normalizeSubtitleCues(parseSubtitles(ass, 'ass'));
    assert.equal(assCues[0]?.text, 'Top\nLine');

    const unsafe = normalizeSubtitleCues([
      { id: 'xss', startSec: 1, endSec: 3, text: '<style>body{display:none}</style><span style="color:red">Safe</span><script>evil()</script>' },
    ]);
    assert.equal(unsafe[0]?.text, 'Safe');
  });

  it('8: applies subtitle offset and clamps startSec at 0', () => {
    const shifted = applySubtitleOffset(
      [
        { id: 'early', startSec: 0.5, endSec: 1.5, text: 'Dropped' },
        { id: 'clamp', startSec: 1.0, endSec: 3.0, text: 'Clamped' },
        { id: 'keep', startSec: 5.0, endSec: 7.0, text: 'Kept' },
      ],
      -2000,
    );
    assert.deepEqual(shifted.map((c) => [c.id, c.startSec, c.endSec]), [
      ['clamp', 0, 1],
      ['keep', 3, 5],
    ]);
  });

  it('9: selects forced/default/preferred subtitle track and avoids bitmap burn-in when disabled', () => {
    const tracks = [
      { id: 'pgs', language: 'en', requiresServerBurnIn: true, default: true },
      { id: 'fr-forced', language: 'fr', forced: true },
      { id: 'en-text', language: 'en-US', requiresServerBurnIn: false },
    ];
    assert.equal(selectPreferredSubtitleTrack(tracks, { mode: 'off' }), null);
    assert.equal(selectPreferredSubtitleTrack(tracks, { preferredLanguages: ['en'], allowServerBurnIn: false })?.id, 'en-text');
    assert.equal(selectPreferredSubtitleTrack(tracks, { mode: 'forced-only' })?.id, 'fr-forced');
    assert.equal(selectPreferredSubtitleTrack([{ id: 'pgs-only', language: 'ja', requiresServerBurnIn: true }], { allowServerBurnIn: false }), null);
  });

  it('10: selects preferred audio track with default and first-track fallback', () => {
    const audio = [
      { id: 'a1', language: 'ja', default: false },
      { id: 'a2', language: 'en-US', default: true },
    ];
    assert.equal(selectPreferredAudioTrack(audio, { preferredLanguages: ['ja'] })?.id, 'a1');
    assert.equal(selectPreferredAudioTrack(audio, { preferredLanguages: ['es'] })?.id, 'a2');
    assert.equal(selectPreferredAudioTrack([{ id: 'only', language: 'de' }], { preferredLanguages: ['es'] })?.id, 'only');
  });
});

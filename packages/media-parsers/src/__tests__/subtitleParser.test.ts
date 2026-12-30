import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  detectSubtitleFormat,
  formatSubtitleStyleCss,
  getActiveCues,
  parseSubtitles,
} from '#media-parsers/subtitleParser';

describe('parseSubtitles & getActiveCues', () => {
  it('parses WebVTT and SRT, strips XSS markup, and resolves active cues by time', () => {
    const vtt = `WEBVTT\n\nNOTE ignore comment\n\n00:01.000 --> 00:04.000 align:start\n<script>alert(1)</script>Hello <b>World</b>`;
    assert.equal(detectSubtitleFormat(vtt), 'vtt');
    const cues = parseSubtitles(vtt);
    assert.equal(cues.length, 1);
    assert.equal(cues[0]?.text, 'alert(1)Hello World');
    assert.equal(getActiveCues(cues, 1.0).length, 1);
    assert.equal(getActiveCues(cues, 4.0).length, 0);

    const css = formatSubtitleStyleCss({ fontSize: 'large', backgroundOpacity: 2, edgeStyle: 'outline' });
    assert.equal(css.fontSize, '1.35rem');
    assert.equal(css.backgroundColor, 'rgba(0, 0, 0, 1)');
  });

  it('handles UTF-8 BOM-prefixed VTT, SRT, and CRLF/CR line endings', () => {
    const bomVtt = '\uFEFFWEBVTT\r\n\r\n00:00:01.000 --> 00:00:03.000\r\nBOM VTT';
    assert.equal(detectSubtitleFormat(bomVtt), 'vtt');
    assert.equal(parseSubtitles(bomVtt)[0]?.text, 'BOM VTT');

    const bomSrt = '\uFEFF1\r00:00:02,500 --> 00:00:05,000\rBOM SRT\r\r2\r00:00:06,000 --> 00:00:04,000\rReversed';
    assert.equal(detectSubtitleFormat(bomSrt), 'srt');
    const srtCues = parseSubtitles(bomSrt);
    assert.equal(srtCues.length, 1);
    assert.equal(srtCues[0]?.id, '1');
    assert.equal(srtCues[0]?.startSec, 2.5);
  });

  it('parses BOM-prefixed ASS/SSA with custom Format columns and override tags', () => {
    const ass = [
      '\uFEFF[Script Info]',
      'Title: Test',
      '[Events]',
      'Format: Start, End, Text',
      'Dialogue: 0:00:01.50, 0:00:03.50, {\\i1}Line 1\\NLine 2\\nLine 3',
      'Dialogue: bad, 0:00:04.00, Ignored',
    ].join('\r\n');
    assert.equal(detectSubtitleFormat(ass), 'ass');
    const cues = parseSubtitles(ass);
    assert.equal(cues.length, 1);
    assert.equal(cues[0]?.startSec, 1.5);
    assert.equal(cues[0]?.text, 'Line 1\nLine 2\nLine 3');
  });
});

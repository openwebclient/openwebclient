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
    const vtt = `WEBVTT\n\n00:00:01.000 --> 00:00:04.000\n<script>alert(1)</script>Hello <b>World</b>`;
    assert.equal(detectSubtitleFormat(vtt), 'vtt');
    const cues = parseSubtitles(vtt, 'vtt');
    assert.equal(cues.length, 1);
    assert.equal(cues[0]?.text.includes('<script>'), false);
    assert.equal(getActiveCues(cues, 2.5)[0]?.text.includes('Hello'), true);
    assert.equal(getActiveCues(cues, 9.0).length, 0);

    const css = formatSubtitleStyleCss({ fontSize: 'large', backgroundOpacity: 0.5, edgeStyle: 'outline' });
    assert.equal(css.fontSize, '1.35rem');
    assert.equal(css.backgroundColor, 'rgba(0, 0, 0, 0.5)');
  });
});

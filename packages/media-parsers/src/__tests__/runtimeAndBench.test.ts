import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, it } from 'node:test';
import zlib from 'node:zlib';
import { buildBifBuffer, parseBif } from '#media-parsers/bifParser';
import { parseM3uPlaylist } from '#media-parsers/parseM3uPlaylist';
import { parseSubtitles } from '#media-parsers/subtitleParser';

const PKG_ROOT = path.resolve(import.meta.dirname, '../..');
const FORBIDDEN_DOM_RE = /\b(window|document|HTMLElement|localStorage|sessionStorage|XMLHttpRequest)\b/;

describe('OSS packaging, zero-DOM audit & throughput benchmarks', () => {
  it('ships zero DOM/window globals in compiled dist/ modules and preserves sideEffects: false', async () => {
    const pkg = JSON.parse(await fs.readFile(path.join(PKG_ROOT, 'package.json'), 'utf8')) as {
      sideEffects: boolean;
      exports: Record<string, unknown>;
    };
    assert.equal(pkg.sideEffects, false);
    for (const subpath of ['.', './subtitles', './bif', './m3u', './youtube', './cbz', './epub', './zip']) {
      assert.ok(subpath in pkg.exports, `Missing subpath export ${subpath}`);
    }

    const distFiles = [
      'index.js',
      'subtitleParser.js',
      'bifParser.js',
      'parseM3uPlaylist.js',
      'parseYouTubeUrl.js',
      'books/cbzDecoder.js',
      'books/epubPdfDecoders.js',
      'books/zipReader.js',
      'books/zipBuilder.js',
    ];
    for (const rel of distFiles) {
      const code = await fs.readFile(path.join(PKG_ROOT, 'dist', rel), 'utf8');
      const noStringsOrComments = code
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/.*$/gm, '')
        .replace(/(['"`])(?:\\.|(?!\1)[^\\])*\1/g, '');
      assert.equal(FORBIDDEN_DOM_RE.test(noStringsOrComments), false, `DOM global leaked in dist/${rel}`);
      assert.ok(zlib.gzipSync(Buffer.from(code)).byteLength < 2500, `Unexpectedly large gzip for ${rel}`);
    }
  });

  it('parses 1,000 BIF frames, 1,000 WebVTT cues, and 500 M3U entries within tight latency budgets', () => {
    const bifBytes = buildBifBuffer(
      Array.from({ length: 1000 }, (_, i) => ({ timestampIndex: i * 10, data: new Uint8Array([0xff, 0xd8, i & 0xff]) })),
    );
    const vtt = [
      'WEBVTT',
      ...Array.from({ length: 1000 }, (_, i) => `\n\n00:${String(Math.floor(i / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}.000 --> 00:${String(Math.floor((i + 1) / 60)).padStart(2, '0')}:${String((i + 1) % 60).padStart(2, '0')}.000\nCue ${i}`),
    ].join('');
    const m3u = ['#EXTM3U', ...Array.from({ length: 500 }, (_, i) => `#EXTINF:-1,Ch ${i}\nhttps://cdn.example.com/${i}.m3u8`)].join('\n');

    const t0 = performance.now();
    const parsedBif = parseBif(bifBytes);
    const cues = parseSubtitles(vtt, 'vtt');
    const channels = parseM3uPlaylist(m3u, { maxChannels: 500 });
    const elapsedMs = performance.now() - t0;

    assert.equal(parsedBif.imageCount, 1000);
    assert.equal(cues.length, 1000);
    assert.equal(channels.length, 500);
    assert.ok(elapsedMs < 1500, `Benchmark exceeded 1500ms: ${elapsedMs.toFixed(2)}ms`);
  });
});

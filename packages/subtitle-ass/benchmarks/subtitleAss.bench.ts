import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import {
  applySubtitleDelayOffset,
  createAssSubtitleRenderer,
  createLazyJassubBridge,
  mergeDualSubtitleCues,
  normalizeMediaSegments,
  SAMPLE_ASS_SUBTITLE_TRACK,
} from '../dist/index.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(here, '../dist');

const measureDistFootprint = () => {
  const files = fs.readdirSync(distDir).filter((f) => f.endsWith('.js'));
  let rawBytes = 0;
  let gzipBytes = 0;
  for (const file of files) {
    const content = fs.readFileSync(path.join(distDir, file));
    rawBytes += content.byteLength;
    gzipBytes += gzipSync(content).byteLength;
  }
  return { files: files.length, rawBytes, gzipBytes };
};

const bench = (label: string, iterations: number, fn: () => void) => {
  for (let i = 0; i < 1_000; i += 1) fn();
  const start = performance.now();
  for (let i = 0; i < iterations; i += 1) fn();

  const elapsedMs = performance.now() - start;
  const opsPerSec = Math.round((iterations / elapsedMs) * 1000);
  const nsPerOp = Math.round((elapsedMs * 1_000_000) / iterations);
  return { label, iterations, elapsedMs: Number(elapsedMs.toFixed(2)), opsPerSec, nsPerOp };
};

let jassubLoadedBytes = 0;
const coldStartFallback = await createLazyJassubBridge({
  lowMemoryMode: true,
  loadConstructor: async () => {
    jassubLoadedBytes += 650_000;
    return null;
  },
});

const bridge = createAssSubtitleRenderer({
  factory: () => ({
    setTrack() {},
    setCurrentTime() {},
    dispose() {},
  }),
});

const sampleCues = [
  { id: '1', startSec: 1, endSec: 4, text: 'Line 1' },
  { id: '2', startSec: 5, endSec: 9, text: 'Line 2' },
];
const sampleSegments = [
  { Type: 'Intro', StartTicks: 150_000_000, EndTicks: 1_050_000_000 },
  { Type: 'Outro', StartTicks: 13_200_000_000, EndTicks: 14_100_000_000 },
];

const footprint = measureDistFootprint();
const results = [
  bench('bridge.loadAssTrack (rapid switch)', 50_000, () => {
    bridge.loadAssTrack(SAMPLE_ASS_SUBTITLE_TRACK);
  }),
  bench('applySubtitleDelayOffset (2 cues)', 100_000, () => {
    applySubtitleDelayOffset(sampleCues, 250);
  }),
  bench('normalizeMediaSegments (2 segments)', 100_000, () => {
    normalizeMediaSegments(sampleSegments);
  }),
  bench('mergeDualSubtitleCues', 100_000, () => {
    mergeDualSubtitleCues('English', '日本語');
  }),
];

bridge.destroy();
coldStartFallback.destroy();

console.log(JSON.stringify({
  package: '@openwebclient/subtitle-ass',
  coldStartJassubBytesLoaded: jassubLoadedBytes,
  footprint,
  results,
}, null, 2));

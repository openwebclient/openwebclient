import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import {
  createMultiCdnSteeringEngine,
  parseCmsdHeaders,
  parseContentSteeringManifest,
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

const hlsManifest = '#EXTM3U\n#EXT-X-CONTENT-STEERING:SERVER-URI="https://steer.example/v1",PATHWAY-ID="CDN-A"\n';
const cmsdInput = { cmsdStatic: 'br=4500,d=4000', cmsdDynamic: '"cdn-a";etp=12000;mb=8000;rd=15;rtt=24;dl=100' };
const engine = createMultiCdnSteeringEngine({
  pathways: [
    { id: 'cdn-a', baseUrl: 'https://a.cdn.example', priority: 0 },
    { id: 'cdn-b', baseUrl: 'https://b.cdn.example', priority: 1 },
  ],
  now: () => 100_000,
});

const footprint = measureDistFootprint();
const results = [
  bench('parseContentSteeringManifest (HLS)', 100_000, () => {
    parseContentSteeringManifest(hlsManifest);
  }),
  bench('parseCmsdHeaders (Static + Dynamic)', 100_000, () => {
    parseCmsdHeaders(cmsdInput);
  }),
  bench('engine.recordSegmentSample + resolveSegmentUrl', 100_000, () => {
    engine.recordSegmentSample({
      pathwayId: 'cdn-a',
      ok: true,
      status: 200,
      ttfbMs: 22,
      cmsdDynamicHeader: cmsdInput.cmsdDynamic,
    });
    engine.resolveSegmentUrl('seg-1042.m4s');
  }),
];

console.log(JSON.stringify({ package: '@openwebclient/playback-steering', footprint, results }, null, 2));

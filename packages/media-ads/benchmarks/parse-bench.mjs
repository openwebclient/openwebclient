import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import {
  createAdBreakManager,
  createSsaiTimeline,
  parseVastXml,
  parseVmapXml,
} from '../dist/index.js';

const here = dirname(fileURLToPath(import.meta.url));
const distDir = resolve(here, '../dist');

const modules = [
  ['.', 'index.js'],
  ['./vast', 'vastParser.js'],
  ['./vmap', 'vmapParser.js'],
  ['./ssai', 'ssaiTimeline.js'],
  ['./adBreakManager', 'adBreakManager.js'],
  ['./reconciler', 'adBreakReconciler.js'],
  ['./pal', 'palNonce.js'],
  ['./adapters', 'adSdkAdapters.js'],
];

console.log('=== Bundle Footprint (dist/*.js, gzip level 6) ===');
let totalRaw = 0;
let totalGzip = 0;
for (const [subpath, file] of modules) {
  const buf = readFileSync(resolve(distDir, file));
  const gz = gzipSync(buf, { level: 6 });
  if (file !== 'index.js') {
    totalRaw += buf.byteLength;
    totalGzip += gz.byteLength;
  }
  console.log(`${subpath.padEnd(18)} ${file.padEnd(22)} raw=${buf.byteLength} B  gzip=${gz.byteLength} B`);
}
console.log(`TOTAL (non-index): raw=${totalRaw} B  gzip=${totalGzip} B`);

const sampleVast = `<VAST version="4.2"><Ad id="ad-1"><InLine><AdTitle><![CDATA[Sample Ad]]></AdTitle><Impression><![CDATA[https://imp.example/1]]></Impression><Creatives><Creative><Linear skipoffset="25%"><Duration>00:00:30</Duration><TrackingEvents><Tracking event="start">https://trk.example/s</Tracking><Tracking event="firstQuartile">https://trk.example/q1</Tracking><Tracking event="midpoint">https://trk.example/m</Tracking><Tracking event="thirdQuartile">https://trk.example/q3</Tracking><Tracking event="complete">https://trk.example/c</Tracking></TrackingEvents><VideoClicks><ClickThrough>https://click.example/go</ClickThrough></VideoClicks><MediaFiles><MediaFile type="video/mp4" bitrate="2500" width="1280" height="720"><![CDATA[https://cdn.example/ad.mp4]]></MediaFile></MediaFiles></Linear></Creative></Creatives></InLine></Ad></VAST>`;

const sampleVmap = `<vmap:VMAP version="1.0"><vmap:AdBreak breakId="pre" breakType="linear" timeOffset="start"><vmap:AdSource><vmap:AdTagURI>https://ads.example/pre</vmap:AdTagURI></vmap:AdSource></vmap:AdBreak><vmap:AdBreak breakId="mid" breakType="linear" timeOffset="00:10:00"><vmap:AdSource><vmap:AdTagURI>https://ads.example/mid</vmap:AdTagURI></vmap:AdSource></vmap:AdBreak><vmap:AdBreak breakId="post" breakType="linear" timeOffset="end"><vmap:AdSource><vmap:AdTagURI>https://ads.example/post</vmap:AdTagURI></vmap:AdSource></vmap:AdBreak></vmap:VMAP>`;

const bench = (label, iterations, fn) => {
  for (let i = 0; i < 500; i += 1) fn();
  const t0 = performance.now();
  for (let i = 0; i < iterations; i += 1) fn();
  const elapsedMs = performance.now() - t0;
  const opsPerSec = Math.round((iterations / elapsedMs) * 1000);
  const usPerOp = Number(((elapsedMs * 1000) / iterations).toFixed(2));
  console.log(`${label.padEnd(28)} ${opsPerSec.toLocaleString()} ops/s (${usPerOp} us/op)`);
};

console.log('\n=== Microbenchmarks (Node ' + process.version + ') ===');
bench('parseVastXml (VAST 4.2)', 20000, () => parseVastXml(sampleVast));
bench('parseVmapXml (3 breaks)', 20000, () => parseVmapXml(sampleVmap));
bench('ssaiTimeline (map + clamp)', 50000, () => {
  const tl = createSsaiTimeline([
    { id: 'pre', startSec: 0, endSec: 15 },
    { id: 'mid', startSec: 115, endSec: 145 },
  ]);
  tl.contentToStreamTime(100);
  tl.clampSeekOutsideAdBreak(50, 200);
});
bench('adBreakManager (full pod)', 20000, () => {
  const mgr = createAdBreakManager();
  mgr.startPod({ id: 'p1', ads: [{ id: 'a1', durationSec: 20, skippableAfterSec: 5 }] });
  mgr.advance(5);
  mgr.advance(15);
});

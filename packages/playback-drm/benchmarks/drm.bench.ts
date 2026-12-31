import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import {
  createOfflineLicenseManager,
  detectClockSkewMs,
  extractFairPlayContentId,
  HDCP_VERSIONS,
  resolveHdcpResolutionCap,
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

const offline = createOfflineLicenseManager();
const fixedNow = Date.UTC(2026, 11, 31, 12, 0, 0);
const serverDate = new Date(fixedNow + 180_000).toUTCString();
offline.saveLicense({
  itemId: 'asset-42',
  sessionId: 'sess-42',
  keySystem: 'com.widevine.alpha',
  expiresAtMs: fixedNow + 3_600_000,
});

const footprint = measureDistFootprint();
const results = [
  bench('extractFairPlayContentId (skd://)', 100_000, () => {
    extractFairPlayContentId('skd://asset-99');
  }),
  bench('resolveHdcpResolutionCap (HDCP 1.4)', 100_000, () => {
    resolveHdcpResolutionCap(HDCP_VERSIONS.HDCP_1_4);
  }),
  bench('detectClockSkewMs (HTTP Date)', 100_000, () => {
    detectClockSkewMs(serverDate, fixedNow);
  }),
  bench('offlineLicenseManager.getLicense', 100_000, () => {
    offline.getLicense('asset-42', fixedNow);
  }),
];

console.log(JSON.stringify({ package: '@openwebclient/playback-drm', footprint, results }, null, 2));

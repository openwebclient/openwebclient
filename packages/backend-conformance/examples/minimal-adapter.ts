import {
  formatConformanceReport,
  runBackendContractConformance,
  verifySubtitleTrackDeliveryDescriptors,
} from '@openwebclient/backend-conformance';
import { createCapabilityMap } from '@openwebclient/backend-contract/contract';

/** Minimal custom provider adapter implementing the L0 MediaBackendContract surface. */
const createMinimalCustomAdapter = () => ({
  id: 'custom-ott-example',
  capabilities: createCapabilityMap({ markPlayed: true }),
  auth: {
    async getSession() {
      return { userId: 'usr-1', token: 'demo-session-token' };
    },
  },
  profiles: {},
  catalog: {
    async getHomeFeed() {
      return {
        rails: [
          {
            id: 'featured',
            title: 'Featured',
            items: [{ id: 'movie-101', title: 'Sample Feature' }],
          },
        ],
      };
    },
  },
  userData: {},
  playback: {
    async resolvePlaybackInfo(itemId: string) {
      return {
        itemId,
        streamUrl: `https://cdn.example.invalid/hls/${itemId}/master.m3u8`,
        format: 'hls',
        container: 'mpegts',
        videoCodec: 'h264',
        audioCodec: 'aac',
      };
    },
  },
  liveTv: {},
  syncPlay: {},
  sessions: {},
  downloads: {},
  admin: {},
});

const adapter = createMinimalCustomAdapter();
const report = await runBackendContractConformance(() => adapter, {
  mode: 'mock',
});

console.log(formatConformanceReport(report, { capabilities: adapter.capabilities }));

const subtitleSummary = verifySubtitleTrackDeliveryDescriptors([
  {
    id: 'sub-en',
    language: 'en',
    label: 'English',
    codec: 'subrip',
    format: 'vtt',
    fallbackUrls: ['https://cdn.example.invalid/subtitles/en.vtt'],
    requiresServerBurnIn: false,
  },
]);
console.log(`Subtitle check: ${subtitleSummary}`);

if (!report.ok) {
  process.exitCode = 1;
}

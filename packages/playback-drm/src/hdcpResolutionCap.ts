import { HDCP_VERSIONS, isHdcpVersion, type HdcpVersion } from './drmEnums.ts';

/** Video height (px) and bitrate (Kbps) cap enforced for a detected HDCP output tier. */
export interface HdcpResolutionCap {
  readonly hdcp: HdcpVersion;
  readonly maxHeight: number;
  readonly maxBitrateKbps: number;
  readonly downgraded: boolean;
}

const HDCP_RESOLUTION_CAPS: Readonly<Record<HdcpVersion, HdcpResolutionCap>> = Object.freeze({
  [HDCP_VERSIONS.HDCP_2_2]: Object.freeze({
    hdcp: HDCP_VERSIONS.HDCP_2_2,
    maxHeight: 2160,
    maxBitrateKbps: 25000,
    downgraded: false,
  }),
  [HDCP_VERSIONS.HDCP_1_4]: Object.freeze({
    hdcp: HDCP_VERSIONS.HDCP_1_4,
    maxHeight: 1080,
    maxBitrateKbps: 8000,
    downgraded: true,
  }),
  [HDCP_VERSIONS.NONE]: Object.freeze({
    hdcp: HDCP_VERSIONS.NONE,
    maxHeight: 720,
    maxBitrateKbps: 3500,
    downgraded: true,
  }),
});

/** Resolves maximum allowed video height and bitrate for a detected HDCP version. */
export const resolveHdcpResolutionCap = (hdcp: HdcpVersion): HdcpResolutionCap =>
  isHdcpVersion(hdcp) ? HDCP_RESOLUTION_CAPS[hdcp] : HDCP_RESOLUTION_CAPS[HDCP_VERSIONS.NONE];

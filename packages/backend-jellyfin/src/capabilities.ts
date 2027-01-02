import { DEFAULT_MAX_BITRATE_KBPS, type DeviceContext } from '@openwebclient/data-types/device';
import { JELLYFIN_CAPABILITIES } from '@openwebclient/backend-contract/providerCapabilities';
import {
  CAPABILITY_SUBTITLE_PROFILES,
  JELLYFIN_AUDIO_CODEC,
  JELLYFIN_MEDIA_CONTAINER,
  JELLYFIN_PROFILE_MEDIA_TYPE,
  JELLYFIN_TRANSCODE_PROTOCOL,
  JELLYFIN_VIDEO_CODEC,
} from './profiles/deviceProfileRegistry.ts';

export { JELLYFIN_CAPABILITIES };

export const buildJellyfinDeviceProfile = ({
  deviceContext,
  deviceName,
}: {
  deviceContext?: Pick<DeviceContext, 'label' | 'playbackProfile'> | null;
  deviceName: string;
}) => {
  const maxBitrate =
    (deviceContext?.playbackProfile?.maxBitrateKbps || DEFAULT_MAX_BITRATE_KBPS) * 1000;
  return {
    Name: deviceContext?.label || deviceName,
    MaxStreamingBitrate: maxBitrate,
    DirectPlayProfiles: [
      {
        Container: JELLYFIN_MEDIA_CONTAINER.CAPABILITIES_VIDEO,
        Type: JELLYFIN_PROFILE_MEDIA_TYPE.VIDEO,
        VideoCodec: `${JELLYFIN_VIDEO_CODEC.H264},${JELLYFIN_VIDEO_CODEC.VP9},${JELLYFIN_VIDEO_CODEC.AV1}`,
        AudioCodec: `${JELLYFIN_AUDIO_CODEC.AAC},${JELLYFIN_AUDIO_CODEC.MP3},${JELLYFIN_AUDIO_CODEC.OPUS}`,
      },
      { Container: JELLYFIN_MEDIA_CONTAINER.CAPABILITIES_AUDIO, Type: JELLYFIN_PROFILE_MEDIA_TYPE.AUDIO },
    ],
    TranscodingProfiles: [
      {
        Container: JELLYFIN_MEDIA_CONTAINER.TS,
        Type: JELLYFIN_PROFILE_MEDIA_TYPE.VIDEO,
        VideoCodec: JELLYFIN_VIDEO_CODEC.H264,
        AudioCodec: JELLYFIN_AUDIO_CODEC.AAC,
        Protocol: JELLYFIN_TRANSCODE_PROTOCOL.HLS,
      },
    ],
    SubtitleProfiles: CAPABILITY_SUBTITLE_PROFILES.map((entry) => ({ ...entry })),
  };
};

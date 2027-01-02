import { DEFAULT_MAX_BITRATE_KBPS, type DeviceContext } from '@openwebclient/data-types/device';
import { JELLYFIN_CAPABILITIES } from '@openwebclient/backend-contract/providerCapabilities';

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
        Container: 'mp4,m4v,webm',
        Type: 'Video',
        VideoCodec: 'h264,vp9,av1',
        AudioCodec: 'aac,mp3,opus',
      },
      { Container: 'mp3,flac,ogg,aac', Type: 'Audio' },
    ],
    TranscodingProfiles: [
      {
        Container: 'ts',
        Type: 'Video',
        VideoCodec: 'h264',
        AudioCodec: 'aac',
        Protocol: 'hls',
      },
    ],
    SubtitleProfiles: [
      { Format: 'vtt', Method: 'External' },
      { Format: 'srt', Method: 'External' },
      { Format: 'subrip', Method: 'External' },
      { Format: 'ass', Method: 'External' },
      { Format: 'ssa', Method: 'External' },
      { Format: 'pgssub', Method: 'Drop' },
      { Format: 'dvdsub', Method: 'Drop' },
      { Format: 'sub', Method: 'Drop' },
      { Format: 'dvbsub', Method: 'Drop' },
    ],
  };
};

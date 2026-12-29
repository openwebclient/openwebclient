# @openwebclient/media-parsers

Wave-0 zero-DOM media parsers for subtitles, binary BIF trickplay archives, M3U IPTV playlists, and YouTube URLs.

- **Dependencies:** `@openwebclient/data-types` (`Wave 0`)
- **Subpaths:** `.`, `./subtitles`, `./bif`, `./m3u`, `./youtube`, `./package.json`

## Exported Parsers

- `./subtitles`: `detectSubtitleFormat`, `parseSubtitles`, `getActiveCues`, `formatSubtitleStyleCss`
- `./bif`: `BIF_MAGIC`, `parseBif`, `buildBifBuffer`, `BifBuildFrameInput`, `BifFrame`, `BifFrameMeta`, `ParsedBif`
- `./m3u`: `parseM3uPlaylist`, `M3uChannelEntry`
- `./youtube`: `parseYouTubeTimeParam`, `parseYouTubeUrl`, `YouTubeEmbedDescriptor`

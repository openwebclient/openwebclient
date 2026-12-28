/** Verified live HTTP 206 public-domain & open-source video/audio stream descriptors. */
export interface ReferenceStreamDescriptor {
  readonly url: string;
  readonly format: 'dash' | 'hls' | 'direct';
  readonly hasEmbeddedSubtitles?: boolean;
}

/**
 * Verified open-source & public-domain DASH/HLS/MP4/MP3 demo streams across anime, boxing,
 * combat, sci-fi, film noir, space, nature, sports & music. Every entry is 1:1 unique.
 */
export const OPEN_REFERENCE_STREAM_CATALOG = Object.freeze({
  sintel: {
    url: 'https://storage.googleapis.com/shaka-demo-assets/sintel/dash.mpd',
    format: 'dash' as const,
    hasEmbeddedSubtitles: true,
  },
  superman1941: {
    url: 'https://archive.org/download/superman_1941/superman_1941_512kb.mp4',
    format: 'direct' as const,
  },
  supermanMechanicalMonsters: {
    url: 'https://archive.org/download/superman_the_mechanical_monsters/superman_the_mechanical_monsters_512kb.mp4',
    format: 'direct' as const,
  },
  supermanBillionDollarLimited: {
    url: 'https://archive.org/download/billion_dollar_limited/billion_dollar_limited_512kb.mp4',
    format: 'direct' as const,
  },
  supermanElectricEarthquake: {
    url: 'https://archive.org/download/superman_electric_earthquake/superman_electric_earthquake_512kb.mp4',
    format: 'direct' as const,
  },
  supermanArcticGiant: {
    url: 'https://archive.org/download/arctic_giant/arctic_giant_512kb.mp4',
    format: 'direct' as const,
  },
  supermanEleventhHour: {
    url: 'https://archive.org/download/superman_eleventh_hour/superman_eleventh_hour_512kb.mp4',
    format: 'direct' as const,
  },
  gulliversTravels1939: {
    url: 'https://archive.org/download/gullivers_travels1939/gullivers_travels1939_512kb.mp4',
    format: 'direct' as const,
  },
  tearsOfSteel: {
    url: 'https://storage.googleapis.com/shaka-demo-assets/tos-ttml/dash.mpd',
    format: 'dash' as const,
    hasEmbeddedSubtitles: true,
  },
  joeLouis: {
    url: 'https://archive.org/download/TheJoeLouisStory/TheJoeLouisStory.mp4',
    format: 'direct' as const,
  },
  aliVsPatterson: {
    url: 'https://archive.org/download/MuhammadAliVersusFloydPatterson/MuhammadAliVersusFloydPatterson_512kb.mp4',
    format: 'direct' as const,
  },
  boxingSparring: {
    url: 'https://archive.org/download/boxingsparring/Allcomp.ia.mp4',
    format: 'direct' as const,
  },
  combatWrestling: {
    url: 'https://archive.org/download/whs-wrestling-vs-newton-north-february-3-2022/1506-1%20WHSWrestling02032022.mp4',
    format: 'direct' as const,
  },
  theyMadeMeACriminal: {
    url: 'https://archive.org/download/They_Made_Me_A_Criminal_1939/they_made_me_a_criminal_1939_512kb.mp4',
    format: 'direct' as const,
  },
  kidMonkBaroni: {
    url: 'https://archive.org/download/Kid_Monk_Baroni/Kid_Monk_Baroni_512kb.mp4',
    format: 'direct' as const,
  },
  angelOne: {
    url: 'https://storage.googleapis.com/shaka-demo-assets/angel-one/dash.mpd',
    format: 'dash' as const,
    hasEmbeddedSubtitles: true,
  },
  heliocentrism: {
    url: 'https://storage.googleapis.com/shaka-demo-assets/heliocentrism/heliocentrism.mpd',
    format: 'dash' as const,
  },
  bigBuckBunnyHls: {
    url: 'https://storage.googleapis.com/shaka-demo-assets/bbb-dark-truths-hls/hls.m3u8',
    format: 'hls' as const,
  },
  elephantsDream: {
    url: 'https://archive.org/download/ElephantsDream/ed_1024_512kb.mp4',
    format: 'direct' as const,
  },
  theStranger1946: {
    url: 'https://archive.org/download/TheStranger_0/The_Stranger_512kb.mp4',
    format: 'direct' as const,
  },
  scarletStreet1945: {
    url: 'https://archive.org/download/ScarletStreet/Scarlet_Street_512kb.mp4',
    format: 'direct' as const,
  },
  detour1945: {
    url: 'https://archive.org/download/Detour/Detour_512kb.mp4',
    format: 'direct' as const,
  },
  heWalkedByNight1948: {
    url: 'https://archive.org/download/He_Walked_By_Night.avi/He_Walked_By_Night_512kb.mp4',
    format: 'direct' as const,
  },
  hisGirlFriday1940: {
    url: 'https://archive.org/download/his_girl_friday/his_girl_friday_512kb.mp4',
    format: 'direct' as const,
  },
  apollo11Film: {
    url: 'https://archive.org/download/Apollo1116mmOnboardFilm/apollo11_6_1_512kb.mp4',
    format: 'direct' as const,
  },
  nasaLaminarFlow: {
    url: 'https://archive.org/download/MSFC-0601215/0601215_512kb.mp4',
    format: 'direct' as const,
  },
  nasaScientificMethod: {
    url: 'https://archive.org/download/NasaSciFiles-TheScientificMethod/NASAWF-TheScientificMethod_512kb.mp4',
    format: 'direct' as const,
  },
  elephantHerdWildcam: {
    url: 'https://archive.org/download/NationalGeographicWildcamVolunteers_3/elephants_09_19_512kb.mp4',
    format: 'direct' as const,
  },
  wildlifeHdReel: {
    url: 'https://archive.org/download/WildlifeHd/Wildlife_512kb.mp4',
    format: 'direct' as const,
  },
  grazingGeeseReel: {
    url: 'https://archive.org/download/GrazingGeese/GrazingGeese-720_512kb.mp4',
    format: 'direct' as const,
  },
  aprilShowersAudio: {
    url: 'https://archive.org/download/DWK123/ProleteR_-_01_-_April_Showers.mp3',
    format: 'direct' as const,
  },
  retrovisionAudio: {
    url: 'https://archive.org/download/MIXG032/01_Zipp_-_Pour_Quoi_Royale.mp3',
    format: 'direct' as const,
  },
} as const satisfies Record<string, ReferenceStreamDescriptor>);

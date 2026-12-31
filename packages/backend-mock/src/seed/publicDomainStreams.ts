/** Verified live HTTP 206 public-domain & open-source video/audio stream descriptors. */
export interface ReferenceStreamDescriptor {
  readonly url: string;
  readonly format: 'dash' | 'hls' | 'direct';
  readonly hasEmbeddedSubtitles?: boolean;
}

const archive = (path: string): ReferenceStreamDescriptor => ({
  url: `https://archive.org/download/${path}`,
  format: 'direct',
});

const shaka = (
  path: string,
  format: 'dash' | 'hls' = 'dash',
  hasEmbeddedSubtitles?: true,
): ReferenceStreamDescriptor => ({
  url: `https://storage.googleapis.com/shaka-demo-assets/${path}`,
  format,
  ...(hasEmbeddedSubtitles ? { hasEmbeddedSubtitles } : {}),
});

/**
 * Verified open-source & public-domain DASH/HLS/MP4/MP3 demo streams across anime, boxing,
 * combat, sci-fi, film noir, space, nature, sports & music. Every entry is 1:1 unique.
 */
export const OPEN_REFERENCE_STREAM_CATALOG = Object.freeze({
  sintel: shaka('sintel/dash.mpd', 'dash', true),
  superman1941: archive('superman_1941/superman_1941_512kb.mp4'),
  supermanMechanicalMonsters: archive('superman_the_mechanical_monsters/superman_the_mechanical_monsters_512kb.mp4'),
  supermanBillionDollarLimited: archive('billion_dollar_limited/billion_dollar_limited_512kb.mp4'),
  supermanElectricEarthquake: archive('superman_electric_earthquake/superman_electric_earthquake_512kb.mp4'),
  supermanArcticGiant: archive('arctic_giant/arctic_giant_512kb.mp4'),
  supermanEleventhHour: archive('superman_eleventh_hour/superman_eleventh_hour_512kb.mp4'),
  gulliversTravels1939: archive('gullivers_travels1939/gullivers_travels1939_512kb.mp4'),
  tearsOfSteel: shaka('tos-ttml/dash.mpd', 'dash', true),
  joeLouis: archive('TheJoeLouisStory/TheJoeLouisStory.mp4'),
  aliVsPatterson: archive('MuhammadAliVersusFloydPatterson/MuhammadAliVersusFloydPatterson_512kb.mp4'),
  boxingSparring: archive('boxingsparring/Allcomp.ia.mp4'),
  combatWrestling: archive('whs-wrestling-vs-newton-north-february-3-2022/1506-1%20WHSWrestling02032022.mp4'),
  theyMadeMeACriminal: archive('They_Made_Me_A_Criminal_1939/they_made_me_a_criminal_1939_512kb.mp4'),
  kidMonkBaroni: archive('Kid_Monk_Baroni/Kid_Monk_Baroni_512kb.mp4'),
  angelOne: shaka('angel-one/dash.mpd', 'dash', true),
  heliocentrism: shaka('heliocentrism/heliocentrism.mpd'),
  bigBuckBunnyHls: shaka('bbb-dark-truths-hls/hls.m3u8', 'hls'),
  elephantsDream: archive('ElephantsDream/ed_1024_512kb.mp4'),
  theStranger1946: archive('TheStranger_0/The_Stranger_512kb.mp4'),
  scarletStreet1945: archive('ScarletStreet/Scarlet_Street_512kb.mp4'),
  detour1945: archive('Detour/Detour_512kb.mp4'),
  heWalkedByNight1948: archive('He_Walked_By_Night.avi/He_Walked_By_Night_512kb.mp4'),
  hisGirlFriday1940: archive('his_girl_friday/his_girl_friday_512kb.mp4'),
  apollo11Film: archive('Apollo1116mmOnboardFilm/apollo11_6_1_512kb.mp4'),
  nasaLaminarFlow: archive('MSFC-0601215/0601215_512kb.mp4'),
  nasaScientificMethod: archive('NasaSciFiles-TheScientificMethod/NASAWF-TheScientificMethod_512kb.mp4'),
  elephantHerdWildcam: archive('NationalGeographicWildcamVolunteers_3/elephants_09_19_512kb.mp4'),
  wildlifeHdReel: archive('WildlifeHd/Wildlife_512kb.mp4'),
  grazingGeeseReel: archive('GrazingGeese/GrazingGeese-720_512kb.mp4'),
  aprilShowersAudio: archive('DWK123/ProleteR_-_01_-_April_Showers.mp3'),
  retrovisionAudio: archive('MIXG032/01_Zipp_-_Pour_Quoi_Royale.mp3'),
} as const satisfies Record<string, ReferenceStreamDescriptor>);

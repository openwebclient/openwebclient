/** Narrowed Jellyfin REST user summary returned by `GET /Users`. */
export interface JellyfinUserSummary {
  readonly Id?: string;
  readonly Name?: string;
  readonly Policy?: { readonly IsAdministrator?: boolean; readonly IsDisabled?: boolean };
  readonly LastLoginDate?: string;
}

/** Narrowed Jellyfin scheduled task summary returned by `GET /ScheduledTasks`. */
export interface JellyfinScheduledTaskSummary {
  readonly Id?: string;
  readonly Name?: string;
  readonly State?: string;
  readonly Key?: string;
  readonly CurrentProgressPercentage?: number;
}

/** Narrowed Jellyfin API key summary returned by `GET /Auth/Keys`. */
export interface JellyfinApiKeySummary {
  readonly AccessToken?: string;
  readonly AppName?: string;
  readonly DeviceName?: string;
  readonly DateCreated?: string;
}

/** Narrowed Jellyfin server log summary returned by `GET /System/Logs`. */
export interface JellyfinServerLogSummary {
  readonly Name?: string;
  readonly DateCreated?: string;
  readonly DateModified?: string;
  readonly Size?: number;
}

/** Narrowed item metadata update payload accepted by `POST /Items/{id}`. */
export interface JellyfinItemMetadataPatch {
  readonly Name?: string;
  readonly OriginalTitle?: string;
  readonly Overview?: string;
  readonly OfficialRating?: string;
  readonly ProductionYear?: number;
  readonly Genres?: ReadonlyArray<string>;
}

/** Narrowed remote movie search query accepted by `POST /Items/RemoteSearch/Movie`. */
export interface JellyfinRemoteSearchInfo {
  readonly Name?: string;
  readonly Year?: number;
  readonly ProviderIds?: Readonly<Record<string, string>>;
}

/** Narrowed remote movie search match returned by `POST /Items/RemoteSearch/Movie`. */
export interface JellyfinRemoteSearchResult {
  readonly Name?: string;
  readonly ProductionYear?: number;
  readonly Overview?: string;
  readonly ImageUrl?: string;
  readonly ProviderIds?: Readonly<Record<string, string>>;
}

/** Narrowed collection creation response returned by `POST /Collections`. */
export interface JellyfinCollectionCreateResult {
  readonly Id?: string;
  readonly Name?: string;
}

/** Narrowed startup wizard configuration payload accepted by `POST /Startup/Configuration`. */
export interface JellyfinStartupConfiguration {
  readonly UICulture?: string;
  readonly MetadataCountryCode?: string;
  readonly PreferredMetadataLanguage?: string;
}

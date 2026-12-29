/** L1 capability identifier for federated ActivityPub/PeerTube social features. */
export const FEDERATED_SOCIAL_CAPABILITY = 'federatedSocial' as const;

/** Federated node metadata describing software, domain, and ActivityPub support. */
export interface FederatedInstanceInfo {
  readonly domain: string;
  readonly name: string;
  readonly software: string;
  readonly version: string;
  readonly federationEnabled: boolean;
  readonly supportsActivityPub: boolean;
}

/** Public federated creator channel descriptor. */
export interface FederatedChannelSummary {
  readonly id: string;
  readonly handle: string;
  readonly displayName: string;
  readonly host: string;
  readonly followerCount: number;
  readonly avatarUrl?: string;
}

/** Threaded comment record associated with a federated media item. */
export interface FederatedCommentRecord {
  readonly id: string;
  readonly targetId: string;
  readonly authorHandle: string;
  readonly body: string;
  readonly createdAt: string;
  readonly inReplyToId?: string;
}

/** Follow/unfollow federation state transition result. */
export interface FederationFollowResult {
  readonly actorHandle: string;
  readonly targetHandle: string;
  readonly state: 'following' | 'pending' | 'unfollowed';
}

/** Opt-in L1 extension for federated instance discovery, channels, comments, and follows. */
export interface FederatedSocialExtension {
  getInstanceMetadata(): Promise<FederatedInstanceInfo>;
  listChannels(query?: { readonly search?: string; readonly cursor?: string }): Promise<ReadonlyArray<FederatedChannelSummary>>;
  listComments(targetId: string, cursor?: string): Promise<ReadonlyArray<FederatedCommentRecord>>;
  postComment(targetId: string, body: string, inReplyToId?: string): Promise<FederatedCommentRecord>;
  followChannel(targetHandle: string): Promise<FederationFollowResult>;
  unfollowChannel(targetHandle: string): Promise<FederationFollowResult>;
}

/** Runtime guard verifying whether `value` implements `FederatedSocialExtension`. */
export const isFederatedSocialExtension = (value: unknown): value is FederatedSocialExtension => {
  if (!value || typeof value !== 'object') return false;
  return (
    typeof Reflect.get(value, 'getInstanceMetadata') === 'function' &&
    typeof Reflect.get(value, 'listChannels') === 'function' &&
    typeof Reflect.get(value, 'listComments') === 'function' &&
    typeof Reflect.get(value, 'postComment') === 'function' &&
    typeof Reflect.get(value, 'followChannel') === 'function' &&
    typeof Reflect.get(value, 'unfollowChannel') === 'function'
  );
};

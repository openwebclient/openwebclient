import type { RawMediaItemInput } from '@openwebclient/backend-contract/contract';
import type {
  BookDescriptor,
  ComicArchiveDescriptor,
  MusicAlbumDescriptor,
  PhotoAssetDescriptor,
  RichMediaExtension,
  RichPlaylistDescriptor,
} from '@openwebclient/backend-contract/l1';
import type { JsonHttpRequest, MediaItem } from '@openwebclient/backend-contract/types';
import type { JellyfinAdapterState } from '../authAndProfiles.ts';

/** Creates an L1 `RichMediaExtension` over Jellyfin music albums, playlists, books, comics, and photos. */
export function createJellyfinRichMediaL1({
  request,
  state,
  origin,
  userData,
  richMedia,
}: {
  request: JsonHttpRequest;
  state: JellyfinAdapterState;
  origin: string;
  userData: { getPlaylists(): Promise<MediaItem[]> };
  richMedia: {
    books: { listBooks(libraryId?: string): Promise<MediaItem[]> };
    photos: {
      listPhotos(libraryId?: string): Promise<MediaItem[]>;
      getPhotoUrl(itemId: string): string;
    };
  };
}): RichMediaExtension {
  const uid = () => encodeURIComponent(state.userId ?? '');
  const cleanOrigin = String(origin || '').replace(/\/+$/, '');

  return {
    async listMusicAlbums(): Promise<ReadonlyArray<MusicAlbumDescriptor>> {
      const data = await request<{ Items?: RawMediaItemInput[] }>('GET', `/Users/${uid()}/Items`, {
        query: { IncludeItemTypes: 'MusicAlbum', Recursive: true },
      });
      return (data.Items || []).map((a) => ({
        id: String(a.Id ?? a.id ?? ''),
        title: String(a.Name ?? a.title ?? 'Album'),
        artist: String(a.AlbumArtist ?? a.artist ?? 'Unknown Artist'),
        ...(typeof a.ProductionYear === 'number' ? { year: a.ProductionYear } : {}),
        tracks: [],
      }));
    },
    async listPlaylists(): Promise<ReadonlyArray<RichPlaylistDescriptor>> {
      const items = await userData.getPlaylists();
      return items.map((p) => ({
        id: p.id,
        name: p.title,
        kind: 'mixed',
        itemIds: [],
      }));
    },
    async getBook(bookId: string): Promise<BookDescriptor | null> {
      const books = await richMedia.books.listBooks();
      const found = books.find((b) => b.id === bookId);
      if (!found) return null;
      return {
        id: found.id,
        title: found.title,
        authors: found.artist ? [found.artist] : [],
        format: 'epub',
        chapters: [{ id: `${found.id}-ch-1`, title: found.title, order: 1, href: `${cleanOrigin}/Items/${encodeURIComponent(found.id)}/File` }],
      };
    },
    async getComicArchive(comicId: string): Promise<ComicArchiveDescriptor | null> {
      const books = await richMedia.books.listBooks();
      const found = books.find((b) => b.id === comicId);
      if (!found) return null;
      return {
        id: found.id,
        title: found.title,
        format: 'cbz',
        pageCount: 1,
        pageUrls: [richMedia.photos.getPhotoUrl(found.id)],
      };
    },
    async listPhotos(albumId?: string): Promise<ReadonlyArray<PhotoAssetDescriptor>> {
      const photos = await richMedia.photos.listPhotos(albumId);
      return photos.map((p) => ({
        id: p.id,
        title: p.title,
        ...(p.libraryId ? { albumId: p.libraryId } : {}),
        width: 1920,
        height: 1080,
        url: richMedia.photos.getPhotoUrl(p.id),
        ...(p.posterUrl ? { thumbnailUrl: p.posterUrl } : {}),
      }));
    },
  };
}

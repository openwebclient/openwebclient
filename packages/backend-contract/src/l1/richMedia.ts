/** L1 capability identifier for music albums/playlists, books, comics, and photo galleries. */
export const RICH_MEDIA_CAPABILITY = 'richMedia' as const;

/** Audio track metadata inside a music album or audio playlist. */
export interface MusicTrackDescriptor {
  readonly id: string;
  readonly title: string;
  readonly trackNumber: number;
  readonly durationSec: number;
  readonly streamUrl?: string;
  readonly artist?: string;
}

/** Music album metadata with ordered track list. */
export interface MusicAlbumDescriptor {
  readonly id: string;
  readonly title: string;
  readonly artist: string;
  readonly year?: number;
  readonly coverUrl?: string;
  readonly tracks: ReadonlyArray<MusicTrackDescriptor>;
}

/** Audio, video, or mixed media playlist descriptor. */
export interface RichPlaylistDescriptor {
  readonly id: string;
  readonly name: string;
  readonly kind: 'audio' | 'video' | 'mixed';
  readonly itemIds: ReadonlyArray<string>;
}

/** Single chapter or TOC node within an ebook or audiobook. */
export interface BookChapterDescriptor {
  readonly id: string;
  readonly title: string;
  readonly order: number;
  readonly href: string;
  readonly durationSec?: number;
}

/** Book or audiobook descriptor with chapter navigation. */
export interface BookDescriptor {
  readonly id: string;
  readonly title: string;
  readonly authors: ReadonlyArray<string>;
  readonly format: 'epub' | 'pdf' | 'audiobook';
  readonly chapters: ReadonlyArray<BookChapterDescriptor>;
}

/** Digital comic archive descriptor (CBZ/CBR/PDF). */
export interface ComicArchiveDescriptor {
  readonly id: string;
  readonly title: string;
  readonly issueNumber?: number;
  readonly format: 'cbz' | 'cbr' | 'pdf';
  readonly pageCount: number;
  readonly pageUrls: ReadonlyArray<string>;
}

/** Photo asset descriptor with dimensions and optional album association. */
export interface PhotoAssetDescriptor {
  readonly id: string;
  readonly title: string;
  readonly albumId?: string;
  readonly width: number;
  readonly height: number;
  readonly url: string;
  readonly thumbnailUrl?: string;
  readonly takenAt?: string;
}

/** Opt-in L1 extension for music albums, playlists, books/chapters, comic archives, and photos. */
export interface RichMediaExtension {
  listMusicAlbums(): Promise<ReadonlyArray<MusicAlbumDescriptor>>;
  listPlaylists(): Promise<ReadonlyArray<RichPlaylistDescriptor>>;
  getBook(bookId: string): Promise<BookDescriptor | null>;
  getComicArchive(comicId: string): Promise<ComicArchiveDescriptor | null>;
  listPhotos(albumId?: string): Promise<ReadonlyArray<PhotoAssetDescriptor>>;
}

/** Runtime guard verifying whether `value` implements `RichMediaExtension`. */
export const isRichMediaExtension = (value: unknown): value is RichMediaExtension => {
  if (!value || typeof value !== 'object') return false;
  return (
    typeof Reflect.get(value, 'listMusicAlbums') === 'function' &&
    typeof Reflect.get(value, 'listPlaylists') === 'function' &&
    typeof Reflect.get(value, 'getBook') === 'function' &&
    typeof Reflect.get(value, 'getComicArchive') === 'function' &&
    typeof Reflect.get(value, 'listPhotos') === 'function'
  );
};

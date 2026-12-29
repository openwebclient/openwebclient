import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { decodeCbzArchive } from '../cbzDecoder.ts';
import { buildStoredZipArchive } from '../zipBuilder.ts';

describe('decodeCbzArchive', () => {
  it('decodes .cbz archives in natural numeric order, ignores __MACOSX & text files, and revokes ObjectURLs', async () => {
    const cbz = buildStoredZipArchive([
      { name: 'ch1/page-10.jpg', data: new Uint8Array([0xff, 0xd8, 0x0a, 0xff, 0xd9]) },
      { name: 'ch1/page-2.jpg', data: new Uint8Array([0xff, 0xd8, 0x02, 0xff, 0xd9]) },
      { name: 'ch1/page-1.png', data: new Uint8Array([0x89, 0x50, 0x4e, 0x47]) },
      { name: '__MACOSX/._page-1.png', data: new Uint8Array([0x00]) },
      { name: 'notes.txt', data: 'ignored' },
    ]);

    const activeUrls = new Set<string>();
    let seq = 0;
    const urlApi = {
      createObjectURL() {
        const u = `blob:cbz-${seq += 1}`;
        activeUrls.add(u);
        return u;
      },
      revokeObjectURL(u: string) {
        activeUrls.delete(u);
      },
    };

    const decoded = await decodeCbzArchive(cbz, { title: 'Manga Vol. 1', urlApi });
    assert.equal(decoded.state.format, 'cbz');
    assert.equal(decoded.state.title, 'Manga Vol. 1');
    assert.deepEqual(
      decoded.state.pages.map((p) => p.chapterTitle),
      ['ch1/page-1.png', 'ch1/page-2.jpg', 'ch1/page-10.jpg'],
    );
    assert.equal(activeUrls.size, 3);
    decoded.revoke();
    assert.equal(activeUrls.size, 0);
  });
});

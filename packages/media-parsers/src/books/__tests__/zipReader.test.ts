import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildStoredZipArchive } from '../zipBuilder.ts';
import { parseZipArchive, sanitizeZipPath } from '../zipReader.ts';

describe('parseZipArchive & sanitizeZipPath', () => {
  it('normalizes safe ZIP paths and rejects parent-traversal segments', () => {
    assert.equal(sanitizeZipPath('/OEBPS\\ch1.xhtml'), 'OEBPS/ch1.xhtml');
    assert.throws(() => sanitizeZipPath('../etc/passwd'), /Unsafe ZIP/);
    assert.throws(() => sanitizeZipPath('foo/../../bar'), /Unsafe ZIP/);
  });

  it('parses stored ZIP entries, skips directory entries, and rejects malformed buffers', async () => {
    const zip = buildStoredZipArchive([
      { name: 'META-INF/container.xml', data: '<container/>' },
      { name: 'OEBPS/content.opf', data: '<package/>' },
    ]);
    const parsed = await parseZipArchive(zip);
    assert.equal(parsed.entries.length, 2);
    assert.equal(await parsed.get('META-INF/container.xml')?.readText(), '<container/>');
    assert.equal(parsed.get('missing.txt'), undefined);

    await assert.rejects(() => parseZipArchive(new Uint8Array([1, 2, 3])), /buffer too small/);
    await assert.rejects(() => parseZipArchive(new Uint8Array(30)), /EOCD/);
  });

  it('rejects corrupted central directories, local headers, out-of-bounds slices, and unsupported methods', async () => {
    const zip = buildStoredZipArchive([{ name: 'a.txt', data: 'hello' }]);
    const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
    const cdOffset = view.getUint32(zip.byteLength - 6, true);

    const badCd = zip.slice();
    badCd[cdOffset] = 0xff;
    await assert.rejects(() => parseZipArchive(badCd), /central directory header/);

    const badLocal = zip.slice();
    badLocal[0] = 0xff;
    await assert.rejects(() => parseZipArchive(badLocal), /local file header/);

    const badBounds = zip.slice();
    new DataView(badBounds.buffer).setUint32(cdOffset + 20, 99999, true);
    await assert.rejects(() => parseZipArchive(badBounds), /exceeds archive bounds/);

    const badMethod = zip.slice();
    new DataView(badMethod.buffer).setUint16(cdOffset + 10, 99, true);
    const parsedBadMethod = await parseZipArchive(badMethod);
    const entry = parsedBadMethod.entries[0];
    assert.ok(entry);
    await assert.rejects(() => entry.readBytes(), /Unsupported ZIP compression method 99/);
  });
});

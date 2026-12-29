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

  it('parses stored ZIP entries and rejects malformed or truncated buffers', async () => {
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
});

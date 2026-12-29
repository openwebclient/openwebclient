import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildStoredZipArchive } from '../zipBuilder.ts';
import { parseZipArchive } from '../zipReader.ts';

describe('buildStoredZipArchive', () => {
  it('builds valid method-0 ZIP archives and rejects ZIP-slip paths', async () => {
    assert.throws(() => buildStoredZipArchive([{ name: '../evil.jpg', data: 'x' }]), /Unsafe ZIP/);

    const archiveBytes = buildStoredZipArchive([
      { name: 'a.txt', data: 'hello' },
      { name: 'dir/b.bin', data: new Uint8Array([1, 2, 3]) },
    ]);
    const parsed = await parseZipArchive(archiveBytes);
    assert.equal(parsed.entries.length, 2);
    assert.equal(await parsed.get('a.txt')?.readText(), 'hello');
    assert.deepEqual(await parsed.get('dir/b.bin')?.readBytes(), new Uint8Array([1, 2, 3]));
  });
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  decodeBookArchive,
  decodeEpubArchive,
  decodePdfDocument,
} from '../epubPdfDecoders.ts';
import { buildStoredZipArchive } from '../zipBuilder.ts';

describe('decodeEpubArchive, decodePdfDocument & decodeBookArchive', () => {
  it('decodes .epub archives via container.xml + OPF spine and supports DI epubjsAdapter', async () => {
    const epub = buildStoredZipArchive([
      {
        name: 'META-INF/container.xml',
        data: '<container><rootfiles><rootfile full-path="OEBPS/content.opf"/></rootfiles></container>',
      },
      {
        name: 'OEBPS/content.opf',
        data: `<package><metadata><dc:title>OpenClient Chronicles</dc:title></metadata>
          <manifest>
            <item id="c1" href="ch1.xhtml" media-type="application/xhtml+xml"/>
            <item id="c2" href="ch2.xhtml" media-type="application/xhtml+xml"/>
          </manifest>
          <spine><itemref idref="c1"/><itemref idref="c2"/></spine></package>`,
      },
      {
        name: 'OEBPS/ch1.xhtml',
        data: '<html><head><title>Prologue</title></head><body><script>alert(1)</script><p>First chapter text.</p></body></html>',
      },
      {
        name: 'OEBPS/ch2.xhtml',
        data: '<html><body><h1>Chapter 2</h1><p>Second chapter text.</p></body></html>',
      },
    ]);

    const decoded = await decodeBookArchive(epub);
    assert.equal(decoded.state.format, 'epub');
    assert.equal(decoded.state.title, 'OpenClient Chronicles');
    assert.equal(decoded.state.pages.length, 2);
    assert.equal(decoded.state.pages[0]?.chapterTitle, 'Prologue');
    assert.doesNotMatch(decoded.state.pages[0]?.text ?? '', /alert/);
    assert.match(decoded.state.pages[1]?.text ?? '', /Second chapter text/);

    const custom = await decodeEpubArchive(epub, {
      epubjsAdapter: {
        async decode(_bytes, title) {
          return { title: title || 'DI EPUB', format: 'epub', pages: [{ index: 0, text: 'Rendered via epubjs' }], currentPage: 0 };
        },
      },
    });
    assert.equal(custom.state.pages[0]?.text, 'Rendered via epubjs');
  });

  it('decodes .pdf text streams, validates %PDF- magic, and supports DI pdfjsAdapter', async () => {
    const pdfBytes = new TextEncoder().encode(
      '%PDF-1.4\n1 0 obj << /Type /Page >> BT (Hello OpenClient PDF) Tj ET endobj\n2 0 obj << /Type /Page >> BT (Page Two Content) Tj ET endobj\n%%EOF',
    );
    const decoded = await decodeBookArchive(pdfBytes, { title: 'Spec PDF' });
    assert.equal(decoded.state.format, 'pdf');
    assert.equal(decoded.state.pages.length, 2);
    assert.equal(decoded.state.pages[0]?.text, 'Hello OpenClient PDF');
    assert.equal(decoded.state.pages[1]?.text, 'Page Two Content');

    await assert.rejects(
      () => decodePdfDocument(new TextEncoder().encode('NOT-A-PDF')),
      /missing %PDF- magic header/,
    );

    const viaAdapter = await decodePdfDocument(pdfBytes, {
      pdfjsAdapter: {
        async decode() {
          return { title: 'DI PDF', format: 'pdf', pages: [{ index: 0, text: 'Rendered via pdf.js' }], currentPage: 0 };
        },
      },
    });
    assert.equal(viaAdapter.state.pages[0]?.text, 'Rendered via pdf.js');
  });

  it('sniffs CBZ ZIP archives automatically when META-INF/container.xml is absent', async () => {
    const cbz = buildStoredZipArchive([
      { name: 'page-1.jpg', data: new Uint8Array([0xff, 0xd8, 0x01, 0xff, 0xd9]) },
    ]);
    const decoded = await decodeBookArchive(cbz, { title: 'Auto CBZ' });
    assert.equal(decoded.state.format, 'cbz');
    assert.equal(decoded.state.pages.length, 1);
    decoded.revoke();
  });
});

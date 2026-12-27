import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { stripDistCommentsFromCode, stripPackageDistComments } from '../strip-dist-comments.ts';

describe('strip-dist-comments', () => {
  it('strips JSDoc and line comments while keeping sourceMappingURL, strings, and regexes intact', () => {
    const input = [
      '/** Module JSDoc header that should be stripped */',
      'export const url = "https://example.com/*not-a-comment*/";',
      '// inline comment',
      'export const pattern = /\\/\\*keep\\*\\//g;',
      'export function greet() { return "hello // world"; }',
      '//# sourceMappingURL=greet.js.map',
      '',
    ].join('\n');

    const output = stripDistCommentsFromCode(input);
    assert.ok(!output.includes('Module JSDoc header'));
    assert.ok(!output.includes('inline comment'));
    assert.ok(output.includes('"https://example.com/*not-a-comment*/"'));
    assert.ok(output.includes('/\\/\\*keep\\*\\//g'));
    assert.ok(output.includes('"hello // world"'));
    assert.ok(output.includes('//# sourceMappingURL=greet.js.map'));
  });

  it('strips leading indentation outside multiline template literals while preserving line count', () => {
    const input = [
      '    export function render() {',
      '        const tpl = `line one',
      '    keep-indent',
      '        keep-more`;',
      '        return tpl;',
      '    }',
      '',
    ].join('\n');
    const output = stripDistCommentsFromCode(input);
    assert.equal(output.split('\n').length, input.split('\n').length);
    assert.ok(output.startsWith('export function render() {'));
    assert.ok(output.includes('const tpl = `line one\n    keep-indent\n        keep-more`;'));
  });

  it('strips .js comments in packages/*/dist without touching .d.ts files', async () => {
    const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'owc-strip-'));
    try {
      const distDir = path.join(tmpRoot, 'packages', 'core', 'dist');
      await fs.mkdir(distDir, { recursive: true });
      await fs.writeFile(path.join(distDir, 'index.js'), '/** Strip me */\nexport const x = 1;\n//# sourceMappingURL=index.js.map\n');
      await fs.writeFile(path.join(distDir, 'index.d.ts'), '/** Keep hover docs */\nexport declare const x: number;\n');

      const res = await stripPackageDistComments(tmpRoot);
      assert.equal(res.filesProcessed, 1);
      assert.ok(res.bytesSaved > 0);

      const jsAfter = await fs.readFile(path.join(distDir, 'index.js'), 'utf8');
      const dtsAfter = await fs.readFile(path.join(distDir, 'index.d.ts'), 'utf8');
      assert.ok(!jsAfter.includes('Strip me'));
      assert.ok(jsAfter.includes('//# sourceMappingURL=index.js.map'));
      assert.ok(dtsAfter.includes('Keep hover docs'));
    } finally {
      await fs.rm(tmpRoot, { recursive: true, force: true });
    }
  });
});

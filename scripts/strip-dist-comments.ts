#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { stripLeadingIndentation } from './distWhitespace.ts';
import { optimizeDistJs } from './minifyDistModule.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

/** Collect byte ranges of leading/trailing JS comments while preserving sourceMap directives. */
const collectCommentSpans = (source: string, sourceFile: ts.SourceFile): Array<{ pos: number; end: number }> => {
  const spans: Array<{ pos: number; end: number }> = [];
  const seen = new Set<number>();

  const recordRanges = (ranges: ReadonlyArray<ts.CommentRange> | undefined): void => {
    if (!ranges) return;
    for (const range of ranges) {
      if (seen.has(range.pos)) continue;
      const snippet = source.slice(range.pos, range.end);
      if (snippet.startsWith('//# sourceMappingURL=')) continue;
      seen.add(range.pos);
      spans.push({ pos: range.pos, end: range.end });
    }
  };

  const visit = (node: ts.Node): void => {
    recordRanges(ts.getLeadingCommentRanges(source, node.pos));
    recordRanges(ts.getTrailingCommentRanges(source, node.end));
    ts.forEachChild(node, visit);
  };

  visit(sourceFile);
  spans.sort((a, b) => a.pos - b.pos);
  return spans;
};

/** Strips JS comments and safe leading indentation from dist output (preserves sourceMappingURL and multiline literals). */
export const stripDistCommentsFromCode = (source: string, fileName = 'module.js'): string => {
  const sourceFile = ts.createSourceFile(fileName, source, ts.ScriptTarget.ES2022, true, ts.ScriptKind.JS);
  const spans = collectCommentSpans(source, sourceFile);

  let out = source;
  if (spans.length > 0) {
    let cursor = 0;
    let stripped = '';

    for (const span of spans) {
      if (span.pos < cursor) continue;
      stripped += source.slice(cursor, span.pos);
      cursor = span.end;
    }
    out = stripped + source.slice(cursor);
  }

  return stripLeadingIndentation(out.replace(/\n{3,}/g, '\n\n'), fileName);
};

const listDistJsFiles = async (dir: string): Promise<string[]> => {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const results: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await listDistJsFiles(fullPath)));
    } else if (entry.name.endsWith('.js')) {
      results.push(fullPath);
    }
  }

  return results;
};

/** Strip runtime comments from emitted package dist JavaScript files under rootDir. */
export const stripPackageDistComments = async (rootDir = ROOT): Promise<{ filesProcessed: number; bytesSaved: number }> => {
  const packagesDir = path.join(rootDir, 'packages');
  const pkgEntries = await fs.readdir(packagesDir, { withFileTypes: true });
  let filesProcessed = 0;
  let bytesSaved = 0;

  for (const pkg of pkgEntries) {
    if (!pkg.isDirectory()) continue;
    const distDir = path.join(packagesDir, pkg.name, 'dist');
    const jsFiles = await listDistJsFiles(distDir);

    for (const filePath of jsFiles) {
      const original = await fs.readFile(filePath, 'utf8');
      const stripped = optimizeDistJs(stripDistCommentsFromCode(original, filePath), filePath);

      if (stripped !== original) {
        await fs.writeFile(filePath, stripped, 'utf8');
        bytesSaved += Buffer.byteLength(original, 'utf8') - Buffer.byteLength(stripped, 'utf8');
      }

      filesProcessed += 1;
    }
  }
  return { filesProcessed, bytesSaved };
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await stripPackageDistComments();
  console.log(JSON.stringify(result));
}

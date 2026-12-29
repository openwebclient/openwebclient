import ts from 'typescript';

const collectLiteralRanges = (source: string, fileName: string): Array<{ pos: number; end: number }> => {
  const sourceFile = ts.createSourceFile(fileName, source, ts.ScriptTarget.ES2022, true, ts.ScriptKind.JS);
  const ranges: Array<{ pos: number; end: number }> = [];

  const visit = (node: ts.Node): void => {
    if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateExpression(node) ||
      ts.isRegularExpressionLiteral(node)
    ) {
      ranges.push({ pos: node.getStart(sourceFile), end: node.getEnd() });
    }
    ts.forEachChild(node, visit);
  };

  visit(sourceFile);
  return ranges;
};

/** Strips leading line indentation from compiled JS while preserving multiline string/template/regex content. */
export const stripLeadingIndentation = (source: string, fileName = 'module.js'): string => {
  if (!/^[ \t]+/m.test(source)) return source;

  const literalRanges = collectLiteralRanges(source, fileName);
  const lines = source.split('\n');
  let literalIndex = 0;
  let offset = 0;

  const output = lines.map((line) => {
    const lineStart = offset;
    offset += line.length + 1;
    const indentMatch = /^[ \t]+/.exec(line);
    if (!indentMatch) return line;

    while (literalIndex < literalRanges.length && (literalRanges[literalIndex]?.end ?? 0) <= lineStart) {
      literalIndex += 1;
    }
    const range = literalRanges[literalIndex];
    if (range && range.pos <= lineStart && lineStart < range.end) return line;
    return line.slice(indentMatch[0].length);
  });

  return output.join('\n');
};

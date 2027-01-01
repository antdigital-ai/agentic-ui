import { describe, expect, it } from 'vitest';
import { parseLargeTable } from '../parseLargeTable';
import { getMarkdownParser } from '../remarkParse';

const parser = getMarkdownParser();
const parse = (input: string) => parser.parse(input);
const header = '| name | value |\n|:---|---:|';
const rows = Array.from(
  { length: 135 },
  (_, i) => '| **数据** ' + i + ' | [link](https://example.org) ' + i + ' |',
).join('\n');
describe('large GFM tables', () => {
  it.each(['', '<!-- {"chartType":"line"} -->\n'])(
    'preserves every source position with prefix %s',
    (prefix) => {
      const text = prefix + header + '\n' + rows + (prefix ? '\n' : '');
      expect(parseLargeTable(text, parse)).toStrictEqual(parse(text));
    },
  );
  it('keeps mixed documents on the default path', () => {
    expect(
      parseLargeTable(header + '\n' + rows + '\n\nparagraph', parse),
    ).toBeUndefined();
    expect(parseLargeTable(header + '\n| one | two |', parse)).toBeUndefined();
  });
  it.each([1, 2])(
    'discards partial results when batch %i is not a table',
    (badBatch) => {
      let batch = 0;
      const result = parseLargeTable(header + '\n' + rows, (source) => {
        batch++;
        return parse(batch === badBatch ? 'a paragraph' : source);
      });
      expect(result).toBeUndefined();
      expect(batch).toBe(badBatch);
    },
  );
});

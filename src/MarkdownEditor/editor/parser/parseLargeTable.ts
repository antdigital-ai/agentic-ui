import type { Root } from 'mdast';
import { visit } from 'unist-util-visit';

const batchSize = 64;

// The GFM resolver scans earlier edits for each cell. Bound that work for
// standalone data tables. Keep the real parser for inline syntax and alignment.
export function parseLargeTable(
  source: string,
  parse: (markdown: string) => Root,
): Root | undefined {
  if (
    source.length < 4096 ||
    source.includes('\r') ||
    !(source.startsWith('|') || source.startsWith('<!--'))
  )
    return;
  const lines = source.split('\n');
  if (lines.at(-1) === '') lines.pop();
  const header =
    lines[0].startsWith('<!--') && lines[0].endsWith('-->') ? 1 : 0;
  const first = header + 2;
  if (
    lines.length <= first + batchSize ||
    !/^\|[ :|-]+\|$/.test(lines[header + 1]) ||
    !lines
      .slice(header)
      .every((line) => line.startsWith('|') && line.endsWith('|'))
  )
    return;
  const prefix = lines.slice(0, first);
  const tree = parse(lines.slice(0, first + batchSize).join('\n'));
  const table = tree.children.at(-1);
  if (
    table?.type !== 'table' ||
    tree.children.length !== header + 1 ||
    table.children.length !== batchSize + 1 ||
    !table.position ||
    !tree.position
  )
    return;
  let offset = 0;
  for (
    let start = first + batchSize;
    start < lines.length;
    start += batchSize
  ) {
    for (let i = start - batchSize; i < start; i++)
      offset += lines[i].length + 1;
    const rows = lines.slice(start, start + batchSize);
    const last = start + batchSize >= lines.length;
    const part = parse(
      [...prefix, ...rows].join('\n') +
        (last && source.endsWith('\n') ? '\n' : ''),
    );
    const block = part.children.at(-1);
    if (
      block?.type !== 'table' ||
      block.children.length !== rows.length + 1 ||
      !block.position ||
      !part.position
    )
      return;
    // Positions may share point objects. Shift each point exactly once.
    const shifted = new WeakSet<object>();
    visit(part, (node) => {
      if (!node.position) return;
      for (const point of [node.position.start, node.position.end]) {
        if (shifted.has(point)) continue;
        shifted.add(point);
        point.line += start - first;
        if (point.offset !== undefined) point.offset += offset;
      }
    });
    table.children.push(...block.children.slice(1));
    table.position.end = block.position.end;
    tree.position.end = part.position.end;
  }
  return tree;
}

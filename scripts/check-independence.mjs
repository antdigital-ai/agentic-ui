import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const pkg = require('../package.json');
const forbidden =
  /^(?:antd(?:-\w+)?|@ant-design\/[^/]+|@rc-component\/[^/]+|rc-util|rc-resize-observer)(?:\/|$)/;
const issues = [];
function check(id, file) {
  if (id !== pkg.name && !id.startsWith(pkg.name + '/') && forbidden.test(id))
    issues.push(file + ' → ' + id);
}
for (const field of [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
]) {
  Object.keys(pkg[field] ?? {}).forEach((id) =>
    check(id, 'package.json (' + field + ')'),
  );
}
const lock = readFileSync('pnpm-lock.yaml', 'utf8');
for (const match of lock.matchAll(/^  ['"]?([@\w/-]+)@[^\n]*:\s*$/gm))
  check(match[1], 'pnpm-lock.yaml');

function scan(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!['node_modules', '.rspress', 'dist-cache'].includes(entry.name))
        scan(file);
    } else if (/\.(?:[cm]?[tj]sx?|mdx?|css|less)$/.test(file)) {
      const source = readFileSync(file, 'utf8');
      for (const match of source.matchAll(
        /(?:\bfrom\s*|\bimport\s*|@import\s*|\b(?:import|require|mock|doMock|importActual)\s*\(\s*)['"]([^'"\r\n]+)['"]/g,
      ))
        check(match[1], file);
    }
  }
}
for (const dir of [
  'src',
  'docs',
  'guidelines',
  'e2e',
  'home',
  'theme',
  'tests',
  '_test_helpers',
  'scripts',
  'dist',
]) {
  if (existsSync(dir)) scan(dir);
}
if (issues.length) throw new Error(issues.join('\n'));
console.log(
  'No Ant Design packages found in the manifest, lockfile or scanned imports.',
);

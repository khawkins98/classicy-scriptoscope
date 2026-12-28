import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { revision } from './version.mjs';

const archives = readdirSync('dist', { recursive: true }).filter(file => /\.(sit|rsrc)$/i.test(file));
const expected = [
  ['scheme.rsrc', 'meta.json'],
  ['crayon-os/scheme.sit', 'crayon-os/meta.json'],
  ['apple-lisa/scheme.sit', 'apple-lisa/meta.json'],
];
assert.equal(archives.length, expected.length, 'Unexpected number of bundled schemes');
const credits = readFileSync('dist/credits.txt', 'utf8');
assert(credits.includes(revision));
for (const [file, metadata] of expected) {
  const original = readFileSync('.runtime/' + file);
  assert(archives.some(asset => readFileSync('dist/' + asset).equals(original)), file);
  assert(credits.includes(readFileSync('.runtime/' + metadata, 'utf8')), metadata);
}
assert(readFileSync('dist/dependencies.md', 'utf8').includes('@classicy/classicy'));
console.log('Three scheme archives, provenance and notices verified for ' + revision);

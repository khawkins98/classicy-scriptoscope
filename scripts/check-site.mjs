import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { revision } from './version.mjs';

const archives = readdirSync('dist', { recursive: true }).filter(file => /\.(sit|rsrc)$/i.test(file));
assert.equal(archives.length, 1, 'Only the Reference archive belongs in the site');
assert(readFileSync('dist/' + archives[0]).equals(readFileSync('.runtime/scheme.rsrc')));
const credits = readFileSync('dist/credits.txt', 'utf8');
assert(credits.includes(revision));
assert(credits.includes(readFileSync('.runtime/meta.json', 'utf8')));
assert(readFileSync('dist/dependencies.md', 'utf8').includes('@classicy/classicy'));
console.log('Reference archive, provenance and notices verified for ' + revision);

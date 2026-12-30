import { readFileSync } from 'node:fs';
import { revision } from './version.mjs';

const read = path => { try { return readFileSync(path, 'utf8'); } catch { return ''; } };
const version = path => JSON.parse(read(path) || '{}').version;
const installed = version('node_modules/@khawkins98/scriptoscope/package.json');

if (!installed || read('.schemes/revision.txt').trim() !== revision) {
  throw new Error('Run npm run bootstrap to install Scriptoscope and its scheme archives.');
}
if (installed !== version('.schemes/source-package.json')) {
  throw new Error(`scripts/version.mjs does not point at the commit for Scriptoscope ${installed}.`);
}

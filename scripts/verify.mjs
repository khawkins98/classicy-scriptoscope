import { readFileSync } from 'node:fs';
import { revision } from './version.mjs';
import { getWindowGeometry } from '@khawkins98/scriptoscope/renderer';

if (readFileSync('.runtime/revision.txt', 'utf8').trim() !== revision || typeof getWindowGeometry !== 'function') {
  throw new Error('Run npm run bootstrap to rebuild the pinned Scriptoscope renderer.');
}

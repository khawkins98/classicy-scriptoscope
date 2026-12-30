// Fetch the scheme archives, which the npm package leaves out. Only Git is needed.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { revision } from './version.mjs';

const files = {
  'scheme.rsrc': 'authoring/schemes/scriptoscope/scheme.rsrc',
  'meta.json': 'authoring/schemes/scriptoscope/meta.json',
  // Keep the entire StuffIt bundles, including documentation and desktop files.
  'crayon-os/scheme.sit': 'themes/crayon-os/scheme.sit',
  'crayon-os/meta.json': 'themes/crayon-os/meta.json',
  'apple-lisa/scheme.sit': 'themes/apple-lisa/scheme.sit',
  'apple-lisa/meta.json': 'themes/apple-lisa/meta.json',
  // Browser checks only. These frames change width when shaded, unlike the
  // bundled schemes. They never enter the site.
  'tests/1138/scheme.rsrc': 'themes/1138/scheme.rsrc',
  'tests/animals/scheme.sit': 'themes/animals/scheme.sit',
};
const out = resolve('.schemes');
const dir = mkdtempSync(join(tmpdir(), 'scriptoscope-'));
const git = (...args) => execFileSync('git', args, { cwd: dir, stdio: 'inherit' });
try {
  git('init', '-q');
  git('remote', 'add', 'origin', 'https://github.com/khawkins98/scriptoscope.git');
  git('fetch', '-q', '--no-tags', '--depth=1', '--filter=blob:none', 'origin', revision);
  git('checkout', '-q', revision, '--', 'package.json', ...Object.values(files));
  rmSync(out, { recursive: true, force: true });
  for (const [to, from] of Object.entries(files)) cpSync(join(dir, from), join(out, to));
  // Lets verify.mjs catch an archive pin that no longer matches the package.
  cpSync(join(dir, 'package.json'), join(out, 'source-package.json'));
  writeFileSync(join(out, 'revision.txt'), revision + '\n');
} finally {
  rmSync(dir, { recursive: true, force: true });
}

// Runs before npm ci. Only Node 24, Git, npm and tar are needed here.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { revision } from './version.mjs';

const out = resolve('.runtime');
const dir = mkdtempSync(join(tmpdir(), 'scriptoscope-'));
function run(command, ...args) {
  execFileSync(command, args, { cwd: dir, stdio: 'inherit' });
}
try {
  run('git', 'init', '-q');
  run('git', 'fetch', '--no-tags', '--depth=1', 'https://github.com/khawkins98/scriptoscope.git', revision);
  run('git', 'checkout', '--quiet', '--detach', revision);
  run('npm', 'ci', '--no-audit', '--no-fund');
  run('npm', 'run', 'build');
  mkdirSync(out, { recursive: true });
  const tarball = execFileSync('npm', ['pack', '--silent', '--ignore-scripts', '--pack-destination', out],
    { cwd: dir, encoding: 'utf8' }).trim();
  // npm tracks the local directory link so platform-dependent build bytes
  // don't become the integrity hash of a purported registry release.
  rmSync(join(out, 'package'), { recursive: true, force: true });
  run('tar', '-xzf', join(out, tarball), '-C', out);
  for (const file of ['scheme.rsrc', 'meta.json']) {
    cpSync(join(dir, 'authoring/schemes/scriptoscope', file), join(out, file));
  }
  // Keep the entire StuffIt bundles, including documentation and desktop files.
  for (const id of ['crayon-os', 'apple-lisa']) {
    for (const file of ['scheme.sit', 'meta.json']) {
      cpSync(join(dir, 'themes', id, file), join(out, id, file));
    }
  }
  // Browser checks only. These frames change width when shaded, unlike the
  // bundled schemes. They never enter the site.
  for (const file of ['1138/scheme.rsrc', 'animals/scheme.sit']) {
    cpSync(join(dir, 'themes', file), join(out, 'tests', file));
  }
  writeFileSync(join(out, 'revision.txt'), revision + '\n');
} finally {
  rmSync(dir, { recursive: true, force: true });
}

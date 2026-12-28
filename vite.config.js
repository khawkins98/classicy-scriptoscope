import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { revision } from './scripts/version.mjs';

const credits = [
  '.runtime/crayon-os/meta.json', '.runtime/apple-lisa/meta.json',
  'LICENSE', '.runtime/meta.json', '.runtime/package/LICENSE', '.runtime/package/THIRD_PARTY_NOTICES',
  'node_modules/@classicy/classicy/LICENSE', 'node_modules/@classicy/appearance-platinum/LICENSE',
  'node_modules/@classicy/appearance-platinum/src/assets/fonts/README.md',
  'node_modules/@classicy/appearance-platinum/src/assets/fonts/ClassicySchoolbook12-LICENSE.txt',
].map(path => path + '\n\n' + readFileSync(path, 'utf8')).join('\n\n');

export default defineConfig({
  base: '/classicy-scriptoscope/',
  build: { license: { fileName: 'dependencies.md' } },
  plugins: [{
    name: 'credits',
    configureServer(server) {
      server.middlewares.use('/classicy-scriptoscope/credits.txt', (_, res) => res.end(credits));
    },
    generateBundle() {
      const source = `Scriptoscope × Classicy\n\nScriptoscope commit ${revision}\nThanks to Robbie Byrd and the Classicy contributors.\nSee dependencies.md for additional license notices.\n\n${credits}`;
      this.emitFile({ type: 'asset', fileName: 'credits.txt', source });
    },
  }],
  optimizeDeps: {
    exclude: ['@classicy/classicy', '@classicy/appearance-platinum'],
    include: ['react-dom', 'react/jsx-runtime', 'classnames', 'howler', 'he'],
  },
});

import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { revision } from './scripts/version.mjs';

const { version } = JSON.parse(readFileSync('node_modules/@khawkins98/scriptoscope/package.json', 'utf8'));
const credits = [
  '.schemes/crayon-os/meta.json', '.schemes/apple-lisa/meta.json',
  'LICENSE', '.schemes/meta.json', 'node_modules/@khawkins98/scriptoscope/LICENSE', 'node_modules/@khawkins98/scriptoscope/THIRD_PARTY_NOTICES',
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
      const source = `Scriptoscope × Classicy\n\nScriptoscope ${version} from npm, scheme archives from commit ${revision}\nThanks to Robbie Byrd and the Classicy contributors.\nSee dependencies.md for additional license notices.\n\n${credits}`;
      this.emitFile({ type: 'asset', fileName: 'credits.txt', source });
    },
  }],
  optimizeDeps: {
    exclude: ['@classicy/classicy', '@classicy/appearance-platinum'],
    include: ['react-dom', 'react/jsx-runtime', 'classnames', 'howler', 'he'],
  },
});

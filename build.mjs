// Bundles src/game.js (plus three.js) and inlines it into a single playable index.html.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const out = await build({
  entryPoints: ['src/game.js'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2020',
  write: false,
  // n8ao can also plug into the 'postprocessing' library, which the game does not use
  plugins: [{ name: 'no-postprocessing', setup(b) { b.onResolve({ filter: /^postprocessing$/ }, () => ({ path: 'pp', namespace: 'pp' })); b.onLoad({ filter: /.*/, namespace: 'pp' }, () => ({ contents: 'export class Pass {}' })); } }],
});
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
  // GLTFLoader probes AVIF support with an embedded AVIF image; hosted-page review rejects that format, so drop the probe
  .replace(/"data:image\/avif;base64,[^"]*"/g, '"data:,"');
const html = readFileSync('src/template.html', 'utf8').replace('/*__BUNDLE__*/', () => js);
writeFileSync('index.html', html);
console.log(`index.html written (${(html.length / 1024).toFixed(0)} kB)`);

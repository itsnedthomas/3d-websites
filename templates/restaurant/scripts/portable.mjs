// Builds the whole room into one HTML file you can double-click, with the models built in.
import { build } from 'esbuild';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';

const files = (await readdir('public/assets')).filter((f) => !f.endsWith('.txt'));
const assets = {
  name: 'assets',
  setup(b) {
    b.onResolve({ filter: /^built-in-assets$/ }, () => ({ path: 'built-in-assets', namespace: 'assets' }));
    b.onLoad({ filter: /.*/, namespace: 'assets' }, () => ({
      resolveDir: process.cwd() + '/public/assets',
      loader: 'js',
      contents:
        files.map((f, i) => `import a${i} from './${f}';`).join('') +
        `export default {${files.map((f, i) => `'${f}':a${i}`).join(',')}};`,
    }));
  },
};
const entry = `import { createRoot } from 'react-dom/client'; import { HallPage } from './components/HallPage'; import assets from 'built-in-assets';
const load = async name => { const a = assets[name]; return a.buffer.slice(a.byteOffset, a.byteOffset + a.byteLength); };
createRoot(document.getElementById('root')).render(<HallPage demo load={load} send={async () => {}} />);`;
const out = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), loader: 'tsx' },
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  jsx: 'automatic',
  target: 'es2022',
  alias: { '@': '.' },
  loader: { '.bin': 'binary', '.glb': 'binary', '.webp': 'binary', '.json': 'binary' },
  define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [assets],
  logLevel: 'warning',
});
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'),
  css = await readFile('app/globals.css', 'utf8'),
  licence = await readFile('public/assets/PEOPLE-LICENCE.txt', 'utf8');
await mkdir('dist', { recursive: true });
await writeFile(
  'dist/olive-and-ash.html',
  `<!DOCTYPE html><html lang="en-GB"><head><!-- The people are from Microsoft Rocketbox.\n${licence}--><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Olive &amp; Ash</title><style>${css}</style></head><body><div id="root"></div><script>${js}</script></body></html>`,
);
console.log('dist/olive-and-ash.html', (js.length / 1e6).toFixed(1), 'MB');

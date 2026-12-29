// Servisi tek dosyada toplar: node yap.mjs <node_modules klasörü> <çıktı>. İkonlar sitenin favicon'undandır.
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const [nm, cikti] = process.argv.slice(2), K = path.join(path.dirname(fileURLToPath(import.meta.url)), 'kaynak');
const { build } = createRequire(path.resolve(nm) + '/x.js')('esbuild');
const ortak = { bundle: true, format: 'esm', write: false, minify: true, legalComments: 'none', nodePaths: [path.resolve(nm)] };
const u = (await build({ ...ortak, entryPoints: [K + '/uygulama.src.js'], target: 'es2022', platform: 'browser' })).outputFiles[0].text;
const lisans = '/* mediabunny (MPL-2.0) içerir: https://github.com/Vanilagy/mediabunny */\n';
const w = (await build({ ...ortak, minify: false, entryPoints: [K + '/worker.js'], loader: { '.html': 'text', '.txt': 'text', '.png': 'binary' },
  plugins: [{ name: 'u', setup(b) { b.onResolve({ filter: /uygulama\.js$/ }, () => ({ path: 'u', namespace: 'u' })); b.onLoad({ filter: /.*/, namespace: 'u' }, () => ({ contents: lisans + u, loader: 'text' })); } }] })).outputFiles[0].text;
writeFileSync(cikti, w); console.log('uygulama', u.length, 'servis', w.length);

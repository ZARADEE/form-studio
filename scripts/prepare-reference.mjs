import fs from 'node:fs/promises';
import path from 'node:path';
import { build } from 'esbuild';

// Source ZIP downloaded using the user's signed-in Edge session. Cache only public media.
const directory = '.research/ownai/pitwall';
let html = await fs.readFile(`${directory}/index.html`, 'utf8');
const urls = [...new Set(html.match(/https:\/\/images\.higgs\.ai\/[^\s"'<>]+/g))];
await fs.mkdir(`${directory}/assets`, { recursive: true });
await Promise.all(urls.map(async (url, i) => {
  const file = `${directory}/assets/${i}.webp`;
  let bytes;
  try { bytes = await fs.readFile(file); }
  catch {
    const response = await fetch(url, { signal: AbortSignal.timeout(90000) });
    if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) throw new Error(`Image ${i}: ${response.status}`);
    bytes = Buffer.from(await response.arrayBuffer()); await fs.writeFile(file, bytes);
  }
  html = html.replaceAll(url, `data:image/webp;base64,${bytes.toString('base64')}`);
  console.log(`Embedded image ${i + 1}/${urls.length}: ${bytes.length}`);
}));
const script = html.match(/<script type="module">([\s\S]*?)<\/script>/)?.[1];
if (!script) throw new Error('Missing source script');
const patched = script.replace('antialias:true,alpha:false', 'antialias:true,preserveDrawingBuffer:true,alpha:false')
  .replace('frame(now){', 'frame(now){if(window.__formCapturing){this.raf=requestAnimationFrame(this.frame);this.last=now;return;}');
const result = await build({ stdin: { contents: patched, resolveDir: process.cwd(), loader: 'js' }, bundle: true, format: 'iife', minify: true, legalComments: 'inline', write: false,
  plugins: [{ name: 'original-three-version', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: path.resolve('node_modules/three-reference/build/three.module.js') })); } }] });
html = html.replace(/<script type="importmap">[\s\S]*?<\/script>/, '').replace(/<script type="module">[\s\S]*?<\/script>/, () => `<script>${result.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>`);
await fs.mkdir('src/assets/materials', { recursive: true });
await fs.writeFile('src/assets/materials/pitwall.html', html);
await fs.copyFile('node_modules/three-reference/LICENSE', 'src/assets/materials/THREE-LICENSE.txt');
console.log(`Offline Pitwall: ${Buffer.byteLength(html)} bytes`);

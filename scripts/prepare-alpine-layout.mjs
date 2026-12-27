import fs from 'node:fs/promises';
const directory = '.research/ownai/alpine';
const html = await fs.readFile(`${directory}/index.html`, 'utf8');
const url = html.match(/https:\/\/images\.higgs\.ai\/[^\s"'<>]+/)[0];
let bytes;
try { bytes = await fs.readFile(`${directory}/hero.webp`); }
catch { const response = await fetch(url, { signal: AbortSignal.timeout(90000) }); if (!response.ok) throw new Error(`Hero: ${response.status}`); bytes = Buffer.from(await response.arrayBuffer()); await fs.writeFile(`${directory}/hero.webp`, bytes); }
await fs.writeFile('src/assets/materials/alpine-hero.txt', `data:image/webp;base64,${bytes.toString('base64')}`);
console.log(`Alpine hero ${bytes.length} bytes`);

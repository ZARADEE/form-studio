import { PNG } from 'pngjs';
import fs from 'node:fs/promises';
const image = new PNG({ width: 256, height: 256 });
for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
  const tile = ((x >= 45 && x < 120) || (x >= 136 && x < 211)) && ((y >= 45 && y < 120) || (y >= 136 && y < 211));
  const color = tile ? x >= 136 && y >= 136 ? [133, 149, 108] : [212, 230, 164] : [28, 34, 24];
  const index = (y * 256 + x) * 4; image.data.set([...color, 255], index);
}
const png = PNG.sync.write(image);
await fs.writeFile('desktop/icon.png', png);
const header = Buffer.alloc(22); header.writeUInt16LE(1, 2); header.writeUInt16LE(1, 4); header.writeUInt16LE(1, 10); header.writeUInt16LE(32, 12); header.writeUInt32LE(png.length, 14); header.writeUInt32LE(22, 18);
await fs.writeFile('desktop/icon.ico', Buffer.concat([header, png]));

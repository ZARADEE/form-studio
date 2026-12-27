import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';

const directory = process.argv[2] || '.research/ownai/pitwall';
const bytes = await fs.readFile(path.join(directory, 'reference.mp4'));
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE, headless: true });
try {
  const page = await browser.newPage();
  await page.setContent('<video muted playsinline></video>');
  const result = await page.evaluate(async data => {
    const video = document.querySelector('video'); video.src = `data:video/mp4;base64,${data}`;
    await new Promise((resolve, reject) => { video.onloadeddata = resolve; video.onerror = () => reject(new Error(video.error?.message || 'Video decode failed')); });
    video.playbackRate = 0.25;
    const width = 280, height = Math.round(width * video.videoHeight / video.videoWidth);
    const tiles = []; let lastFrames = 0, skipped = 0;
    await new Promise(async (resolve, reject) => {
      video.onended = resolve; video.onerror = reject;
      const timeout = setTimeout(() => reject(new Error('Video playback timeout')), Math.ceil(video.duration * 5000) + 10000);
      video.addEventListener('ended', () => clearTimeout(timeout), { once: true });
      const collect = (_now, metadata) => {
        if (lastFrames && metadata.presentedFrames - lastFrames > 1) skipped += metadata.presentedFrames - lastFrames - 1;
        lastFrames = metadata.presentedFrames;
        const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height + 22;
        const ctx = canvas.getContext('2d'); ctx.drawImage(video, 0, 0, width, height); ctx.fillStyle = '#171717'; ctx.fillRect(0, height, width, 22); ctx.fillStyle = '#fff'; ctx.font = '12px sans-serif'; ctx.fillText(`${metadata.mediaTime.toFixed(3)}s / frame ${metadata.presentedFrames}`, 8, height + 15);
        tiles.push(canvas); if (!video.ended) video.requestVideoFrameCallback(collect);
      };
      video.requestVideoFrameCallback(collect); await video.play();
    });
    const sheets = [];
    for (let offset = 0; offset < tiles.length; offset += 30) {
      const group = tiles.slice(offset, offset + 30); const sheet = document.createElement('canvas'); sheet.width = width * 5; sheet.height = (height + 22) * Math.ceil(group.length / 5);
      const ctx = sheet.getContext('2d'); group.forEach((tile, i) => ctx.drawImage(tile, (i % 5) * width, Math.floor(i / 5) * (height + 22))); sheets.push(sheet.toDataURL('image/png'));
    }
    return { duration: video.duration, width: video.videoWidth, height: video.videoHeight, capturedFrames: tiles.length, lastPresentedFrame: lastFrames, skippedPresentedFrames: skipped, sheets };
  }, bytes.toString('base64'));
  await fs.mkdir(path.join(directory, 'frames'), { recursive: true });
  for (const [i, sheet] of result.sheets.entries()) await fs.writeFile(path.join(directory, 'frames', `sheet-${i + 1}.png`), Buffer.from(sheet.split(',')[1], 'base64'));
  delete result.sheets;
  await fs.writeFile(path.join(directory, 'video-coverage.json'), JSON.stringify(result, null, 2)); console.log(result);
} finally { await browser.close(); }

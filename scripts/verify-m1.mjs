import { chromium, expect } from '@playwright/test';
import JSZip from 'jszip';
import { PNG } from 'pngjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

const root = process.cwd();
const output = path.join(root, '.local', 'm1');
await fs.mkdir(output, { recursive: true });
const children = [];
const report = { checks: [], consoleErrors: [], generatedBuild: '', comparison: null };
function pass(name) { report.checks.push(name); console.log(`PASS ${name}`); }
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function server(directory, port) {
  const url = `http://127.0.0.1:${port}`;
  if (await fetch(url).then(r => r.ok, () => false)) return url;
  const child = spawn(process.execPath, [path.join(directory, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: directory, windowsHide: true, stdio: 'pipe' });
  children.push(child);
  let logs = ''; child.stderr.on('data', chunk => { logs += chunk; });
  for (let i = 0; i < 100; i++) { if (await fetch(url).then(r => r.ok, () => false)) return url; if (child.exitCode !== null) throw new Error(logs); await sleep(100); }
  throw new Error(`服务启动超时 ${port}: ${logs}`);
}
let browser;
try {
  const url = await server(root, 5173);
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE, headless: true, args: ['--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('pageerror', error => report.consoleErrors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') report.consoleErrors.push(message.text()); });
  await page.goto(url);
  await expect(page.locator('.project-card')).toHaveCount(1);
  await page.screenshot({ path: path.join(output, 'library.png'), fullPage: true });
  await page.getByRole('button', { name: /^打开 留白/ }).click();
  let frame = page.frameLocator('iframe[title="设计画布"]');
  await expect(frame.locator('canvas')).toHaveAttribute('data-shader-time', '2', { timeout: 30000 });
  pass('示例项目加载自由 / Flex / Grid 与真实 WebGL 画布');
  await page.screenshot({ path: path.join(output, 'editor.png'), fullPage: true });

  const headline = frame.locator('.form-text').filter({ hasText: 'Less, but' });
  await headline.click();
  await page.getByRole('textbox', { name: '文字内容', exact: true }).fill('Design,\nmade yours.');
  await expect(frame.getByText('Design,\nmade yours.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '撤销', exact: true }).click();
  await expect(frame.getByText('Less, but\nbetter.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '重做', exact: true }).click();
  await expect(frame.getByText('Design,\nmade yours.', { exact: true })).toBeVisible();
  pass('属性修改、撤销与重做同步到画布');

  await page.getByRole('combobox', { name: '画布缩放' }).selectOption('0.5');
  await frame.getByText('Design,\nmade yours.', { exact: true }).click();
  await expect(frame.locator('.moveable-control-box')).toBeVisible();
  const beforeX = Number(await page.getByRole('spinbutton', { name: 'X', exact: true }).inputValue());
  const beforeY = Number(await page.getByRole('spinbutton', { name: 'Y', exact: true }).inputValue());
  const bounds = await frame.getByText('Design,\nmade yours.', { exact: true }).boundingBox();
  await page.mouse.move(bounds.x + 25, bounds.y + 25); await page.mouse.down();
  await page.mouse.move(bounds.x + 75, bounds.y + 50, { steps: 10 }); await page.mouse.up();
  await expect.poll(async () => Number(await page.getByRole('spinbutton', { name: 'X', exact: true }).inputValue())).toBeCloseTo(beforeX + 100, 0);
  await expect.poll(async () => Number(await page.getByRole('spinbutton', { name: 'Y', exact: true }).inputValue())).toBeCloseTo(beforeY + 50, 0);
  pass('50% 缩放下的拖动正确换算为画布坐标');

  const beforeWidth = Number(await page.getByRole('textbox', { name: '宽度', exact: true }).inputValue());
  const handle = frame.locator('.moveable-se'); const handleBounds = await handle.boundingBox();
  await page.mouse.move(handleBounds.x + handleBounds.width / 2, handleBounds.y + handleBounds.height / 2); await page.mouse.down();
  await page.mouse.move(handleBounds.x + handleBounds.width / 2 + 40, handleBounds.y + handleBounds.height / 2 + 20, { steps: 10 }); await page.mouse.up();
  await expect.poll(async () => Number(await page.getByRole('textbox', { name: '宽度', exact: true }).inputValue())).toBeCloseTo(beforeWidth + 80, 0);
  pass('50% 缩放下的尺寸手柄正确更新设计数据');

  await page.getByRole('button', { name: '手机断点', exact: true }).click();
  await page.getByRole('textbox', { name: '字号', exact: true }).fill('42');
  await page.getByRole('button', { name: '桌面断点', exact: true }).click();
  await expect(page.getByRole('textbox', { name: '字号', exact: true })).toHaveValue('76');
  pass('断点覆盖独立保存，桌面样式保持原值');

  await page.getByRole('button', { name: '新增页面', exact: true }).click();
  await expect(page.getByRole('combobox', { name: '当前页面' })).toHaveValue(/.+/);
  const secondPage = await page.getByRole('combobox', { name: '当前页面' }).inputValue();
  await page.locator('.editor-material').filter({ hasText: '文字' }).dragTo(frame.locator('.design-page'), { targetPosition: { x: 160, y: 160 } });
  await expect(frame.locator('[data-node-type="text"]')).toHaveCount(1);
  pass('素材从外层面板跨 iframe 拖入设计画布');
  await page.getByRole('textbox', { name: '文字内容', exact: true }).fill('第二页 / It works.');
  await expect(frame.getByText('第二页 / It works.', { exact: true })).toBeVisible();
  pass('新增页面并独立编辑');

  const firstPage = await page.getByRole('combobox', { name: '当前页面' }).locator('option').first().getAttribute('value');
  await page.getByRole('combobox', { name: '当前页面' }).selectOption(firstPage);
  await frame.getByRole('button', { name: '发现更多 ↗' }).locator('..').click();
  await page.getByRole('combobox', { name: '跳转页面', exact: true }).selectOption(secondPage);
  await page.getByRole('button', { name: '预览', exact: true }).click();
  const preview = page.frameLocator('iframe[title="页面预览"]');
  await preview.getByRole('button', { name: '发现更多 ↗' }).click();
  await expect(preview.getByText('第二页 / It works.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '返回设计', exact: true }).click();
  await page.getByRole('combobox', { name: '当前页面' }).selectOption(firstPage);
  pass('预览中的真实按钮能跳转到第二页');

  await page.getByRole('button', { name: '返回项目库', exact: true }).click();
  await page.reload();
  await page.getByRole('button', { name: /^打开 留白/ }).click();
  frame = page.frameLocator('iframe[title="设计画布"]');
  await expect(frame.getByText('Design,\nmade yours.', { exact: true })).toBeVisible();
  await expect(page.getByRole('combobox', { name: '当前页面' }).locator('option')).toHaveCount(2);
  pass('关闭项目并刷新浏览器后恢复设计和页面');

  const slider = page.getByRole('slider', { name: '预览时间', exact: true });
  await slider.fill('3');
  await expect(frame.locator('canvas')).toHaveAttribute('data-shader-time', '3');
  const shaderAt3 = await frame.locator('canvas').screenshot();
  await slider.fill('2');
  await expect(frame.locator('canvas')).toHaveAttribute('data-shader-time', '2');
  const shaderAt2 = await frame.locator('canvas').screenshot();
  if (shaderAt2.equals(shaderAt3)) throw new Error('Shader 定位到不同时间但画面相同');
  await slider.fill('3'); await expect(frame.locator('canvas')).toHaveAttribute('data-shader-time', '3');
  const shaderAt3Again = await frame.locator('canvas').screenshot();
  expect(shaderAt3Again.equals(shaderAt3)).toBe(true);
  await slider.fill('2'); await expect(frame.locator('canvas')).toHaveAttribute('data-shader-time', '2');
  pass('Shader 可确定地定位到任意时间，重复定位得到相同像素');

  await page.getByRole('button', { name: '导出', exact: true }).click();
  async function download(name, destination) {
    const pending = page.waitForEvent('download', { timeout: 30000 });
    await page.getByRole('button', { name }).click();
    const result = await pending; await result.saveAs(path.join(output, destination));
  }
  await download(/当前页面 PNG/, 'page.png');
  await download(/React 项目模板/, 'react-project.zip');
  await download(/可编辑项目包/, 'project.form.zip');
  const png = PNG.sync.read(await fs.readFile(path.join(output, 'page.png')));
  expect([png.width, png.height]).toEqual([1080, 820]);
  pass('实际下载 PNG、React 模板 ZIP 与可编辑项目包');

  const designZip = await JSZip.loadAsync(await fs.readFile(path.join(output, 'project.form.zip')));
  const document = JSON.parse(await designZip.file('project.json').async('string'));
  expect(document.pages).toHaveLength(2);
  const title = Object.values(document.nodes).find(node => node.props.text === 'Design,\nmade yours.');
  expect(title.placement.x).toBe(140); expect(title.placement.y).toBe(138);
  const exportDir = path.join(output, 'react-project'); await fs.mkdir(exportDir, { recursive: true });
  const zip = await JSZip.loadAsync(await fs.readFile(path.join(output, 'react-project.zip')));
  for (const [name, file] of Object.entries(zip.files)) {
    if (file.dir) continue;
    const target = path.resolve(exportDir, name);
    if (!target.startsWith(exportDir + path.sep)) throw new Error('导出 ZIP 路径超出验证目录');
    await fs.mkdir(path.dirname(target), { recursive: true }); await fs.writeFile(target, await file.async('nodebuffer'));
  }
  const npmCli = process.env.npm_execpath;
  if (!npmCli) throw new Error('请通过 npm run verify:m1 运行，以取得当前 npm 路径');
  for (const args of [['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund'], ['run', 'build']]) {
    const result = spawnSync(process.execPath, [npmCli, ...args], { cwd: exportDir, encoding: 'utf8', windowsHide: true, timeout: 120000 });
    report.generatedBuild += result.stdout + result.stderr;
    if (result.status !== 0) throw new Error(`独立项目 ${args.join(' ')} 失败：${result.stdout}\n${result.stderr}`);
  }
  pass('导出项目在独立目录完成依赖安装、TypeScript 检查与生产构建');
  const exportedUrl = await server(exportDir, 5174);
  const exported = await context.newPage(); await exported.setViewportSize({ width: 1080, height: 820 });
  exported.on('pageerror', error => report.consoleErrors.push(`exported: ${error.message}`));
  exported.on('console', message => { if (message.type() === 'error') report.consoleErrors.push(`exported: ${message.text()}`); });
  await exported.goto(`${exportedUrl}/?time=2`);
  await expect(exported.locator('canvas')).toHaveAttribute('data-shader-time', '2', { timeout: 30000 });
  await expect(exported.getByText('Design,\nmade yours.', { exact: true })).toBeVisible();
  const exportedPixels = PNG.sync.read(await exported.locator('.design-page').screenshot({ path: path.join(output, 'exported-page.png') }));
  let changed = 0, largestDifference = 0;
  for (let i = 0; i < png.data.length; i += 4) {
    const difference = Math.max(...[0, 1, 2].map(channel => Math.abs(png.data[i + channel] - exportedPixels.data[i + channel])));
    largestDifference = Math.max(largestDifference, difference); if (difference > 12) changed++;
  }
  report.comparison = { width: png.width, height: png.height, changedPixelRatio: changed / (png.width * png.height), largestDifference };
  expect(report.comparison.changedPixelRatio).toBeLessThan(0.02);
  pass('导出 PNG 与独立运行页面的像素对照通过（差异阈值 2%）');
  await exported.getByRole('button', { name: '发现更多 ↗' }).click();
  await expect(exported.getByText('第二页 / It works.', { exact: true })).toBeVisible();
  pass('独立 React 项目保留页面跳转行为');

  await page.getByRole('button', { name: '关闭弹窗', exact: true }).click();
  await page.getByRole('button', { name: '返回项目库', exact: true }).click();
  await page.locator('input[type="file"]').setInputFiles(path.join(output, 'project.form.zip'));
  await expect(page.getByRole('textbox', { name: '项目名称', exact: true })).toHaveValue(/导入/);
  await expect(page.frameLocator('iframe[title="设计画布"]').getByText('Design,\nmade yours.', { exact: true })).toBeVisible();
  pass('项目包重新导入后可继续编辑');
  expect(report.consoleErrors).toEqual([]);
  console.log('M1 ACCEPTANCE COMPLETE');
} catch (error) {
  try { await browser?.contexts()[0]?.pages()[0]?.screenshot({ path: path.join(output, 'failure.png'), fullPage: true }); } catch {}
  report.failure = String(error); console.error(error); process.exitCode = 1;
} finally {
  await fs.writeFile(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
  await browser?.close();
  children.forEach(child => child.kill());
}

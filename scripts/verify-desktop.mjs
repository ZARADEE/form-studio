import { _electron as electron, expect } from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';
import JSZip from 'jszip';

if (process.argv.includes('--packaged')) process.env.FORM_STUDIO_EXE = path.resolve('release/win-unpacked/Form Studio.exe');
const directory = path.resolve('.local/desktop'); await fs.mkdir(directory, { recursive: true });
const profile = path.join(directory, `profile-${Date.now()}`);
const exports = path.join(directory, `exports-${Date.now()}`); await fs.mkdir(exports, { recursive: true });
const report = { checks: [], errors: [] };
if (process.argv.includes('--packaged')) report.packaged = true;
const pass = text => { console.log(`PASS ${text}`); report.checks.push(text); };
const screenshot = async name => {
  const data = await app.evaluate(async ({ BrowserWindow }) => (await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined, { stayHidden: true })).toPNG().toString('base64'));
  await fs.writeFile(path.join(directory, name), Buffer.from(data, 'base64'));
};
const env = { ...process.env, FORM_STUDIO_VERIFY: '1', FORM_STUDIO_USER_DATA: profile, FORM_STUDIO_EXPORT_DIR: exports };
delete env.ELECTRON_RUN_AS_NODE;
let app;
async function launch() {
  app = await electron.launch({ executablePath: process.env.FORM_STUDIO_EXE || path.resolve('node_modules/electron/dist/electron.exe'), args: [...(process.env.FORM_STUDIO_EXE ? [] : ['.']), '--enable-unsafe-swiftshader'], env });
  const page = await app.firstWindow(); page.on('pageerror', error => report.errors.push(error.message));
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].showInactive());
  page.on('console', message => { if (message.type() === 'error') report.errors.push(message.text()); });
  return page;
}
try {
  let page = await launch();
  await expect(page.locator('.project-card')).toHaveCount(1);
  expect(await page.evaluate(() => window.formDesktop.info())).toMatchObject({ version: '0.5.0', platform: 'win32' });
  expect(await page.evaluate(() => [typeof window.require, typeof window.process])).toEqual(['undefined', 'undefined']);
  pass('桌面协议启动、原生桥接与渲染进程隔离');
  if (process.argv.includes('--workshop')) {
    const {checkWorkshop}=await import('./workshop-check.mjs');
    try { await checkWorkshop(page,screenshot,pass,exports); }
    catch(error) { await screenshot('workshop-failure.png').catch(()=>{});throw error; }
  } else {
  await page.getByRole('button', { name: /^素材库/ }).click();
  await expect(page.locator('.material-showcase')).toHaveCount(180);
  await expect(page.locator('.gallery-image .design-page').first()).toBeVisible();
  await page.evaluate(()=>Promise.all(Array.from(document.images, i => i.decode())));
  await page.waitForTimeout(300);
  await screenshot('materials.png');
  await page.getByLabel('细分分类').selectOption('基础控件');
  await expect(page.locator('.material-showcase')).toHaveCount(10);
  await page.getByRole('button',{name:'预览 开关'}).click();
  await page.getByRole('dialog').getByRole('switch').click();
  await expect(page.getByRole('dialog').getByRole('switch')).toBeChecked();
  await page.getByRole('button',{name:'关闭弹窗'}).click();
  await page.getByLabel('细分分类').selectOption('');
  pass('180 项内置素材、基础控件分类与开关交互');
  await page.getByRole('button',{ name:'预览 Botanical · ASCII 植物登录页' }).click();
  // Playwright's iframe click offsets ignore the parent preview's CSS scale.
  async function clickSample(locator) {
    const box = await page.locator('dialog iframe').boundingBox();
    const point = await locator.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return [(r.left+r.width/2)/innerWidth,(r.top+r.height/2)/innerHeight];
    });
    await page.mouse.click(box.x+box.width*point[0],box.y+box.height*point[1]);
  }
  const plant = page.frameLocator('dialog iframe');
  await expect(plant.locator('#dmCanvas')).toBeVisible();
  await expect(page.locator('dialog .form-source')).toHaveAttribute('data-source-ready','true');
  await clickSample(plant.getByRole('button',{name:'Dither',exact:true}));
  await expect(plant.getByRole('button',{ name:'Dither', exact:true })).toHaveAttribute('aria-pressed','true');
  await screenshot('botanical.png');
  await page.getByRole('button',{name:'关闭弹窗'}).click();
  await page.getByRole('button',{name:'预览 Bento · 设计工作室数据墙'}).click();
  await expect(page.locator('dialog').getByText('32M +')).toBeVisible();
  await page.waitForTimeout(220);
  await screenshot('bento.png');
  await page.getByRole('button',{name:'关闭弹窗'}).click();
  pass('真实缩略图、Bento 图层和植物面板滤镜切换');
  for (const [name, selector] of [['Jellyfish','#jfInput'],['Shark','#skHistory'],['Darkroom','[data-look=warm]']]) {
    await page.getByRole('button',{ name: new RegExp('预览 '+name) }).click();
    await expect(page.locator('dialog .form-source')).toHaveAttribute('data-source-ready','true');
    const view = page.frameLocator('dialog iframe');
    const target = view.locator(selector);
    if(name==='Jellyfish'){
      await target.fill('Hello'); await target.press('Enter');
      await expect(view.locator('#statusOut')).toContainText('Submissions: 1');
    } else {
      await clickSample(target);
      if(name==='Shark') await expect(view.locator('#statusOut')).toContainText('History: open');
      else await expect(target).toHaveAttribute('aria-pressed','true');
    }
    await page.waitForTimeout(250);
    await screenshot(name+'.png');
    await page.getByRole('button',{name:'关闭弹窗'}).click();
  }
  pass('水母指令提交、鲨鱼历史面板、暗室暖色预设切换');
  await page.locator('.material-showcase').first().getByRole('button', { name: '使用素材新建项目' }).click();
  const canvas = page.frameLocator('iframe[title="设计画布"]');
  await expect(canvas.locator('.form-source')).toHaveAttribute('data-source-ready', 'true', { timeout: 45000 });
  const source = canvas.frameLocator('iframe');
  await expect(source.locator('canvas')).toHaveCount(1);
  expect(await source.locator('body').evaluate(() => [typeof window.formDesktop, typeof window.require])).toEqual(['undefined', 'undefined']);
  await screenshot('pitwall-editor.png');
  pass('离线 Pitwall 真正运行 WebGL，素材无法访问桌面 API');
  await canvas.locator('[data-node-type="source"]').click({ position: { x: 20, y: 20 } });
  await page.getByRole('textbox', { name: '主题 --fg', exact: true }).fill('#fce8cf');
  await expect.poll(() => source.locator('#vx').evaluate(e => getComputedStyle(e).getPropertyValue('--fg').trim())).toBe('#fce8cf');
  await page.getByRole('button', { name: '预览', exact: true }).click();
  const preview = page.frameLocator('iframe[title="页面预览"]').frameLocator('iframe');
  await preview.getByRole('button', { name: /Index/ }).click();
  await expect(preview.locator('#index')).toHaveClass(/is-open/);
  await preview.locator('#list button').first().click();
  await expect(preview.locator('#case')).toHaveClass(/is-open/);
  await screenshot('pitwall-case.png');
  await page.getByRole('button', { name: '返回设计' }).click();
  pass('高级素材参数、索引和案例展开交互');
  await page.getByRole('button', { name: '导出', exact: true }).click();
  await page.getByRole('button', { name: /当前页面 PNG/ }).click();
  await expect(page.locator('.toast')).toContainText('已保存', { timeout: 45000 });
  const pngs = (await fs.readdir(exports)).filter(n => n.endsWith('.png'));
  expect(pngs).toHaveLength(1);
  expect((await fs.stat(path.join(exports, pngs[0]))).size).toBeGreaterThan(50000);
  await page.getByRole('button', { name: /React 项目模板/ }).click();
  await expect.poll(async () => (await fs.readdir(exports)).some(n => n.endsWith('-react.zip')), { timeout: 30000 }).toBeTruthy();
  const reactName = (await fs.readdir(exports)).find(n => n.endsWith('-react.zip'));
  const zip = await JSZip.loadAsync(await fs.readFile(path.join(exports, reactName)));
  expect(zip.file('src/core/effects/SourceView.tsx')).toBeTruthy();
  const project = JSON.parse(await zip.file('design/project.json').async('string'));
  const html = Object.values(project.nodes).find(n => n.component.type === 'source').props.html;
  expect(html).toContain('data:image/webp;base64,');
  expect(html).not.toContain('https://images.higgs.ai/');
  await page.getByRole('button', { name: '关闭弹窗' }).click();
  pass('真实 WebGL PNG 捕获与包含离线资源的 React 项目原生保存');
  // Native editable material and three-page image/PDF exports.
  await page.getByRole('button', { name: '返回项目库', exact: true }).click();
  await page.getByRole('button', { name: /^素材库/ }).click();
  await page.locator('.material-showcase').filter({ hasText: 'Pitwall · 案例信息卡' }).getByRole('button', { name: '使用素材新建项目' }).click();
  const editable = page.frameLocator('iframe[title="设计画布"]');
  await editable.getByText('Night Apex', { exact: true }).click();
  await page.getByRole('textbox', { name: '文字内容' }).fill('My racing studio');
  await page.getByRole('button', { name: '组件', exact: true }).click();
  await expect(page.locator('.toast')).toContainText('已保存到素材库');
  await page.getByRole('button', { name: '样式', exact: true }).click();
  for (let i = 0; i < 2; i++) { await page.getByRole('button', { name: '新增页面', exact: true }).click(); await page.locator('.editor-material').filter({ hasText: '文字' }).click(); }
  await page.getByRole('button', { name: '导出', exact: true }).click();
  for (const [label, extension] of [[/全部页面 PNG/, '-pages.zip'], [/项目拼接长图/, '-long.png'], [/项目 PDF/, '-pdf.pdf']]) {
    await page.getByRole('button', { name: label }).click();
    await expect.poll(async () => (await fs.readdir(exports)).some(n => n.endsWith(extension)), { timeout: 45000 }).toBeTruthy();
  }
  const pdfName = (await fs.readdir(exports)).find(n => n.endsWith('-pdf.pdf'));
  const pdf = await fs.readFile(path.join(exports, pdfName), 'latin1'); expect(pdf).toContain('/Count 3');
  const pagesName = (await fs.readdir(exports)).find(n => n.endsWith('-pages.zip'));
  const pages = await JSZip.loadAsync(await fs.readFile(path.join(exports, pagesName))); expect(Object.keys(pages.files).filter(n => n.endsWith('.png'))).toHaveLength(3);
  await page.getByRole('button', { name: '关闭弹窗' }).click();
  await page.getByRole('button', { name: '返回项目库', exact: true }).click();
  pass('原生组件逐层编辑、保存素材、三页 PNG / 长图 / PDF');
  await app.close(); page = await launch();
  await expect(page.locator('.project-card')).toHaveCount(3);
  await page.getByRole('button', { name: /^素材库/ }).click();
  await expect(page.locator('.material-showcase')).toHaveCount(182);
  pass('客户端重启后项目和个人素材恢复');
  const local = new JSZip();
  local.file('demo/index.html', '<!doctype html><html><head><title>Paper Studio</title><link rel="stylesheet" href="styles/layout.css"></head><body><h1>First title</h1><button>Try</button><img src="dot.svg"><script src="action.js"></script></body></html>');
  local.file('demo/styles/layout.css', ':root{--accent:#ffcc00}h1{color:var(--accent)}body{background:white url("../dot.svg") no-repeat}');
  local.file('demo/action.js', 'document.querySelector("button").onclick=()=>document.body.dataset.touched="yes"');
  local.file('demo/dot.svg', '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><circle cx="4" cy="4" r="3"/></svg>');
  await page.locator('[aria-label="选择素材文件"]').setInputFiles([
    {name:'demo.zip',mimeType:'application/zip',buffer:await local.generateAsync({type:'nodebuffer'})},
    {name:'missing.html',mimeType:'text/html',buffer:Buffer.from('<img src="not-found.png">')},
  ]);
  await expect(page.getByRole('alert')).toContainText('not-found.png');
  const imported = page.locator('.material-showcase').filter({hasText:'Paper Studio'});
  await imported.getByRole('button',{name:'预览 Paper Studio'}).click();
  const frame = page.frameLocator('dialog iframe');
  await screenshot("imported.png");
  await expect(page.locator('dialog .form-source')).toHaveAttribute('data-source-ready','true');
  await expect(frame.locator('h1')).toHaveCSS('color','rgb(255, 204, 0)');
  await clickSample(frame.getByText('Try'));
  await expect(frame.locator('body')).toHaveAttribute('data-touched','yes');
  expect(await frame.locator('img').evaluate(el=>el.naturalWidth)).toBe(8);
  await page.getByRole('button',{name:'关闭弹窗'}).click();
  await imported.getByRole('button',{name:'使用素材新建项目'}).click();
  const artboard = page.frameLocator('iframe[title="设计画布"]');
  await artboard.locator('[data-node-type="source"]').click({position:{x:8,y:8}});
  await page.getByRole('textbox',{name:'文案 1',exact:true}).fill('Studio changed');
  await page.getByRole('textbox',{name:'主题 --accent'}).fill('#223344');
  const edited = artboard.frameLocator('iframe').locator('h1');
  await expect(edited).toHaveText('Studio changed');
  await expect(edited).toHaveCSS('color','rgb(34, 51, 68)');
  await page.getByRole('button', { name: '返回项目库', exact: true }).click();
  await app.close(); page = await launch();
  await page.locator('.project-card').filter({hasText:'Paper Studio'}).dblclick();
  await expect(page.frameLocator('iframe[title="设计画布"]').frameLocator('iframe').locator('h1')).toHaveText('Studio changed');
  pass('ZIP 内联图片、CSS、脚本，批量错误隔离，修改文案和主题后重启恢复');
  }
  expect(report.errors).toEqual([]);
} finally {
  if (app) await app.close().catch(() => {});
  await fs.writeFile(path.join(directory, process.argv.includes('--workshop')?'workshop-report.json':'report.json'), JSON.stringify(report, null, 2));
}

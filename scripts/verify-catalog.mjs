import { chromium, expect } from '@playwright/test';
import { createServer } from 'vite';
import fs from 'node:fs/promises';
import path from 'node:path';
import JSZip from 'jszip';

const output=path.resolve('.local/catalog');
await fs.mkdir(output,{recursive:true});
const server=await createServer({server:{host:'127.0.0.1',port:5196,strictPort:true}});
let browser;
try {
  await server.listen();
  browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,headless:true});
  const page=await browser.newPage({viewport:{width:1500,height:1000}});
  page.setDefaultTimeout(9000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',msg=>{ if(msg.type()==='error')errors.push(msg.text().slice(0,200)); });
  const shot=async name=>{ await page.waitForTimeout(260); await page.screenshot({path:path.join(output,name+'.png')}); };
  const button=name=>page.getByRole('button',{name,exact:typeof name==='string'});
  const cards=page.locator('.material-showcase');
  const clickTab=name=>page.locator('.gallery-tabs').getByRole('button',{name}).click();
  await page.goto(server.resolvedUrls.local[0]);
  await button(/^素材库/).click();
  await expect(cards).toHaveCount(180);
  await expect(cards.nth(2).locator('img')).toBeVisible();
  await shot('collection');
  for(let i=0;i<180;i+=4) {
    await cards.nth(i).scrollIntoViewIfNeeded();
    await expect(cards.nth(i).locator('.design-page,.type-sample')).toHaveCount(1);
  }
  await expect(page.locator('.gallery-image .design-page')).toHaveCount(114);
  await expect(page.locator('.gallery-image .type-sample')).toHaveCount(66);
  await page.evaluate(()=>Promise.all(Array.from(document.querySelectorAll('.gallery-image img'),img=>img.decode())));
  function overflows(scope) {
    const bad=[];
    for(const el of scope.querySelectorAll('.design-node')) {
      const s=getComputedStyle(el);
      if(!el.offsetWidth || s.display==='none')continue;
      if(el.scrollWidth>el.clientWidth+2 || el.scrollHeight>el.clientHeight+2)
        bad.push([el.textContent.slice(0,22),el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]);
    }
    return bad;
  }
  const problems=[];
  const audit=async (name,locator)=>{
    const details=await locator.evaluate(overflows);
    if(details.length)problems.push({name,details});
  };
  const names=await cards.locator('h3').allTextContents();
  const catalog=await page.evaluate(async()=>{
    const {builtInMaterials}=await import('/src/core/registry/library.ts');
    return builtInMaterials.filter(m=>m.id.startsWith('form-'));
  });
  expect(catalog.length).toBe(100);
  for(const item of catalog)await audit(item.name,cards.nth(names.indexOf(item.name)));
  console.log('PASS 180 gallery previews and image decoding');
  await page.locator('.gallery-tabs').scrollIntoViewIfNeeded();
  await clickTab(/^样式/);await expect(cards).toHaveCount(66);
  await page.getByLabel('细分分类').selectOption('纹理图案');
  await expect(cards).toHaveCount(8);
  await page.locator('.gallery-head').scrollIntoViewIfNeeded();
  await shot('textures');
  await button('收藏 蓝图坐标').click();
  await page.reload();await button(/^素材库/).click();
  await clickTab(/^收藏/);await expect(cards).toHaveCount(1);
  await clickTab(/^组件/);await expect(cards).toHaveCount(95);
  await page.getByLabel('细分分类').selectOption('基础控件');
  await expect(cards).toHaveCount(10);
  await button('预览 开关').click();
  const toggle=page.getByRole('dialog').getByRole('switch');
  await toggle.click();
  await expect(toggle).toBeChecked();
  await button('关闭弹窗').click();
  await page.getByLabel('细分分类').selectOption('');
  await page.getByLabel('搜索素材库').fill('输入 form 配送');
  await expect(cards).toHaveCount(1);
  await button('预览 配送偏好').click();
  await page.getByRole('dialog').getByRole('combobox').selectOption({label:'门店自提'});
  await page.getByRole('dialog').getByRole('checkbox').check();
  await button('关闭弹窗').click();
  await cards.first().getByRole('button',{name:'使用素材新建项目'}).click();
  const canvas=page.frameLocator('iframe[title="设计画布"]');
  await canvas.locator('[data-node-type="input"]').first().click();
  await expect(page.getByLabel('控件类型')).toHaveValue('select');
  await page.getByLabel('下拉选项').fill('门店自提\n送货到家');
  await page.locator('.quick-finishes summary').click();
  await page.getByLabel('样式分组').selectOption('线性渐变');
  await button('应用样式 日落杏子').click();
  await expect(canvas.locator('[data-node-type="input"]').first()).toHaveCSS('background-image',/linear-gradient/);
  await page.getByLabel('筛选素材分类').selectOption('数据图表');
  await expect(page.locator('.shelf-entry')).toHaveCount(8);
  await shot('editor');
  await button('预览 点阵天气').click();
  await expect(page.getByRole('dialog').getByText('23°')).toBeVisible();
  await button('关闭弹窗').click();
  await button('预览').click();
  const preview=page.frameLocator('iframe[title="页面预览"]');
  await preview.getByRole('combobox').selectOption('送货到家');
  await preview.getByRole('checkbox').check();
  await button('返回设计').click();
  await button('导出').click();
  for(const [label,name] of [[/React 项目模板/,'fields.zip'],[/当前页面 PNG/,'fields.png']]){
    const job=page.waitForEvent('download',{timeout:25000});
    await button(label).click();
    await (await job).saveAs(path.join(output,name));
  }
  await button('关闭弹窗').click();
  const zip=await JSZip.loadAsync(await fs.readFile(path.join(output,'fields.zip')));
  const doc=JSON.parse(await zip.file('design/project.json').async('string'));
  expect(Object.values(doc.nodes).some(n=>n.props.options?.includes('送货到家')&&n.style.background.includes('linear-gradient'))).toBeTruthy();
  console.log('PASS favorites, search, field editing, preset, live preview, React and PNG export');
  for(const item of catalog.filter(m=>m.kind==='layout')){
    await page.evaluate(async id=>{
      const { useStudio }=await import('/src/app/store.ts');
      await useStudio.getState().createFromMaterial(id);
    },item.id);
    await expect(canvas.locator('.design-page')).toHaveAttribute('data-page-id',await page.evaluate(async()=> (await import('/src/app/store.ts')).useStudio.getState().pageId));
    for(const [mode,width] of [['平板',768],['手机',390]]){
      await button(mode+'断点').click();
      await expect(canvas.locator('.design-page')).toHaveCSS('width',width+'px');
      await audit(item.name+mode,canvas.locator('.design-page'));
    }
  }
  await fs.writeFile(path.join(output,'audit.json'),JSON.stringify({problems,errors},null,2));
  expect(errors).toEqual([]);
  expect(problems).toEqual([]);
  console.log('PASS 100 native designs on desktop and all 10 new layout breakpoints');
  await button('返回项目库').click();
  await page.locator('input[accept=".zip,.json"]').setInputFiles(path.resolve('release/examples/Catalog.form.zip'));
  await expect(canvas.getByText(/下一颗行星/)).toBeVisible();
  await button('桌面断点').click();
  await button('预览').click();
  for (const text of ['运营总览','我的工作日','夏日选物','周末放映室','需要什么帮助？']) {
    await preview.getByRole('button',{name:/下一页/}).click();
    await expect(preview.getByText(text,{exact:true})).toBeVisible();
  }
  await preview.getByRole('button',{name:/回首页/}).click();
  await expect(preview.getByText(/下一颗行星/)).toBeVisible();
  await button('返回设计').click();
  await button('导出').click();
  for (const [label,file] of [[/全部页面 PNG/,'Catalog-pages.zip'],[/React 项目模板/,'Catalog-react.zip']]){
    const download=page.waitForEvent('download',{timeout:45000});
    await button(label).click();
    await (await download).saveAs(path.resolve('release/examples',file));
  }
  const pages=await JSZip.loadAsync(await fs.readFile('release/examples/Catalog-pages.zip'));
  expect(Object.keys(pages.files).filter(name=>name.endsWith('.png'))).toHaveLength(6);
  expect(errors).toEqual([]);
  console.log('PASS example project, six navigation steps, six PNGs and React export');
} finally {
  await browser?.close();
  await server.close();
}

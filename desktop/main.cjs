const { app, BrowserWindow, Menu, dialog, ipcMain, net, protocol, shell } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { randomUUID } = require('node:crypto');
const materialSources = new Map();

protocol.registerSchemesAsPrivileged([{ scheme: 'form', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);
if (process.env.FORM_STUDIO_USER_DATA) app.setPath('userData', path.resolve(process.env.FORM_STUDIO_USER_DATA));
const verifying = process.env.FORM_STUDIO_VERIFY === '1';
const origin = 'form://studio';
let window;
let quitting = false;

function trusted(event) {
  if (!window || event.sender !== window.webContents || event.senderFrame !== window.webContents.mainFrame || !event.senderFrame.url.startsWith(`${origin}/`)) throw new Error('不允许来自该页面的桌面请求');
}
function safeName(name) { return path.basename(String(name)).replace(/[<>:"/\\|?*\x00-\x1f]/g, '-').slice(0, 160) || 'project.form.zip'; }
function command(value) { window?.webContents.send('desktop:command', value); }
function external(url) { if (/^https?:\/\//i.test(url)) void shell.openExternal(url); }

ipcMain.handle('desktop:info', event => { trusted(event); return { version: app.getVersion(), platform: process.platform }; });
ipcMain.handle('desktop:mount-source', (event, html) => {
  trusted(event);
  if (typeof html !== 'string' || Buffer.byteLength(html) > 20 * 1024 * 1024 || materialSources.size >= 64) throw new Error('高级素材超过大小或数量限制');
  const url = `form://material/${randomUUID()}.html`; materialSources.set(url, html); return url;
});
ipcMain.handle('desktop:release-source', (event, url) => { trusted(event); materialSources.delete(String(url)); });
ipcMain.handle('desktop:save', async (event, payload) => {
  trusted(event);
  if (!payload || typeof payload.name !== 'string' || !(payload.data instanceof Uint8Array) || payload.data.byteLength > 150 * 1024 * 1024) throw new Error('导出文件格式或大小无效');
  const filename = safeName(payload.name);
  let target;
  if (verifying && process.env.FORM_STUDIO_EXPORT_DIR) {
    target = path.join(path.resolve(process.env.FORM_STUDIO_EXPORT_DIR), filename);
    await fs.mkdir(path.dirname(target), { recursive: true });
  } else {
    const result = await dialog.showSaveDialog(window, { title: '保存导出文件', defaultPath: filename, filters: [{ name: filename.endsWith('.png') ? 'PNG 图片' : filename.endsWith('.pdf') ? 'PDF 文档' : '项目文件', extensions: [filename.split('.').pop()] }] });
    if (result.canceled || !result.filePath) return { canceled: true };
    target = result.filePath;
  }
  await fs.writeFile(target, payload.data);
  return { canceled: false, name: path.basename(target) };
});
ipcMain.handle('desktop:open', async event => {
  trusted(event);
  const result = await dialog.showOpenDialog(window, { title: '打开形构项目', properties: ['openFile'], filters: [{ name: '形构项目', extensions: ['zip', 'json'] }] });
  if (result.canceled || !result.filePaths[0]) return null;
  const filename = result.filePaths[0];
  const stat = await fs.stat(filename);
  if (stat.size > 50 * 1024 * 1024) throw new Error('项目包不能超过 50 MB');
  return { name: path.basename(filename), data: new Uint8Array(await fs.readFile(filename)) };
});
ipcMain.on('desktop:close-ready', event => { trusted(event); quitting = true; window.close(); });

function installMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: '文件', submenu: [
      { label: '新建项目', accelerator: 'CmdOrCtrl+N', click: () => command('new-project') },
      { label: '打开项目包…', accelerator: 'CmdOrCtrl+O', click: () => command('open-project') },
      { type: 'separator' },
      { label: '保存到本地工作空间', accelerator: 'CmdOrCtrl+S', click: () => command('save-local') },
      { label: '另存为项目包…', accelerator: 'CmdOrCtrl+Shift+S', click: () => command('save-project') },
      { label: '导出 React 项目…', click: () => command('export-react') },
      { type: 'separator' }, { role: 'quit', label: '退出' },
    ] },
    { label: '编辑', submenu: [{ role: 'undo', label: '撤销文本输入' }, { role: 'redo', label: '重做文本输入' }, { type: 'separator' }, { role: 'cut', label: '剪切' }, { role: 'copy', label: '复制' }, { role: 'paste', label: '粘贴' }, { role: 'selectAll', label: '全选' }] },
    { label: '视图', submenu: [{ role: 'resetZoom', label: '实际大小' }, { role: 'zoomIn', label: '放大界面' }, { role: 'zoomOut', label: '缩小界面' }, { type: 'separator' }, { role: 'togglefullscreen', label: '全屏' }, ...(!app.isPackaged ? [{ role: 'toggleDevTools', label: '开发者工具' }] : [])] },
    { label: '帮助', submenu: [{ label: '关于形构', click: () => dialog.showMessageBox(window, { type: 'info', title: '关于形构 FORM', message: `形构 FORM ${app.getVersion()}`, detail: '本地可视化前端构建平台\n项目保存在本机，可导出项目包备份与迁移。' }) }] },
  ]));
}

async function createWindow() {
  window = new BrowserWindow({ width: 1500, height: 1000, minWidth: 1100, minHeight: 740, title: '形构 FORM', backgroundColor: '#191a18', show: false, icon: path.join(__dirname, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true, spellcheck: false },
  });
  window.webContents.setWindowOpenHandler(({ url }) => { external(url); return { action: 'deny' }; });
  window.webContents.on('will-navigate', (event, url) => { if (!url.startsWith(`${origin}/`)) { event.preventDefault(); external(url); } });
  window.webContents.session.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  window.on('close', event => {
    if (quitting || verifying) return;
    event.preventDefault(); command('before-close');
  });
  await window.loadURL(`${origin}/index.html`);
  if (!verifying) window.show();
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (window) { if (window.isMinimized()) window.restore(); window.show(); window.focus(); } });
  app.whenReady().then(async () => {
    const dist = path.join(app.getAppPath(), 'dist');
    protocol.handle('form', async request => {
      const url = new URL(request.url);
      if (url.host === 'material') {
        const html = materialSources.get(url.href);
        return html ? new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'; sandbox allow-scripts" } }) : new Response('Not found', { status: 404 });
      }
      if (url.host !== 'studio') return new Response('Forbidden', { status: 403 });
      let decoded;
      try { decoded = decodeURIComponent(url.pathname); } catch { return new Response('Bad path', { status: 400 }); }
      const target = path.resolve(dist, `.${decoded === '/' ? '/index.html' : decoded}`);
      if (!target.startsWith(dist + path.sep)) return new Response('Forbidden', { status: 403 });
      try {
        const response = await net.fetch(pathToFileURL(target).toString());
        const headers = new Headers(response.headers);
        headers.set('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https: http:; font-src 'self' data: https:; connect-src 'self' https: http:; frame-src 'self' form://material about: blob: data:; worker-src 'self' blob:; object-src 'none'");
        return new Response(response.body, { status: response.status, headers });
      } catch { return new Response('Not found', { status: 404 }); }
    });
    installMenu(); await createWindow();
  }).catch(error => { console.error(error); app.quit(); });
  app.on('window-all-closed', () => app.quit());
}

import JSZip from 'jszip';
import { matchingEdition } from './interactive';
import { createNode } from './materials';
import { newId } from '../schema/project';
import type { LibraryMaterial } from './library';

const limit = 14_000_000;
const types: Record<string,string> = { png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', svg: 'image/svg+xml', avif: 'image/avif', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf' };

// Parse in a detached document with no browsing context. Scripts only run in SourceView.
function parse(raw: string) {
  const doc = document.implementation.createHTMLDocument('');
  doc.documentElement.innerHTML = raw;
  doc.querySelectorAll('base,meta[http-equiv],link:not([rel=stylesheet]),iframe,object,embed').forEach(n => n.remove());
  return doc;
}

export function sourceMaterial(html: string, fallback: string): LibraryMaterial {
  const doc = parse(html);
  if (!doc.body.children.length) throw new Error('网页没有可展示的内容');
  const vars: Record<string,string> = {};
  for (const style of doc.querySelectorAll('style')) {
    for (const section of style.textContent.matchAll(/:root\s*\{([^}]*)\}/g)) {
      for (const [, key, value] of section[1].matchAll(/(--[\w-]+)\s*:\s*([^;{}]+)/g)) {
        if (Object.keys(vars).length < 24 && value.length <= 100) vars[key] = value.trim();
      }
    }
  }
  let count = 0;
  doc.querySelectorAll('[data-form-copy]').forEach(e => e.removeAttribute('data-form-copy'));
  for (const el of doc.querySelectorAll('h1,h2,h3,h4,p,button,a,label')) {
    const text = el.textContent?.trim();
    if (!text || text.length > 180 || el.children.length || count >= 24) continue;
    const key = 'copy-' + ++count;
    el.setAttribute('data-form-copy', key);
    vars[key] = text;
  }
  const name = (fallback || doc.title || '网页设计').slice(0,160);
  const root = createNode('source', 0, 0);
  root.name = name;
  const prepared = '<!doctype html>' + doc.documentElement.outerHTML;
  if (prepared.length > limit) throw new Error('内联资源后的网页超过 14 MB');
  root.props = { html: prepared, variables: JSON.stringify(vars) };
  root.style = { width: 1080, height: 760, overflow: 'hidden' };
  return { id: newId(), name, kind: 'layout', description: '离线网页 · ' + count + ' 处文案 · ' + (Object.keys(vars).length-count) + ' 个主题变量',
    rootId: root.id, nodes: { [root.id]: root }, updatedAt: new Date().toISOString(), builtin: false };
}

export async function readMaterial(file: File): Promise<unknown> {
  if (file.size > 20 * 1024 * 1024) throw new Error('素材文件不能超过 20 MB');
  if (/\.json$/i.test(file.name)) return JSON.parse(await file.text());
  const packed = /\.zip$/i.test(file.name);
  const zip = packed ? await JSZip.loadAsync(await file.arrayBuffer()) : null;
  const entries = Object.keys(zip?.files ?? {}).filter(n => /\.html?$/i.test(n) && !n.startsWith('__MACOSX/'));
  const entry = entries.find(n => /^index\.html?$/i.test(n)) ?? entries.find(n => /\/index\.html?$/i.test(n)) ?? entries[0];
  if (packed && !entry) throw new Error('ZIP 中缺少 index.html');
  let remaining = limit;
  function read(path: string, format: 'string' | 'base64'): Promise<string> {
    const item = zip?.file(path);
    if (!item) throw new Error('缺少本地文件 ' + path.slice(0,100) + '，请连同资源一起打包');
    return new Promise((resolve, reject) => {
      const parts: Uint8Array[] = [];
      const stream = (item as JSZip.JSZipObject & { internalStream(type: 'uint8array'): JSZip.JSZipStreamHelper<Uint8Array> }).internalStream('uint8array');
      stream.on('data', chunk => {
        remaining -= chunk.byteLength;
        if (remaining < 0) { stream.pause(); reject(new Error('解压后的资源过大')); }
        else parts.push(chunk);
      });
      stream.on('error', reject);
      stream.on('end', () => {
        if (format === 'string') {
          const decoder = new TextDecoder();
          resolve(parts.map(chunk => decoder.decode(chunk, {stream:true})).join('') + decoder.decode());
        } else resolve(btoa(parts.map(chunk => String.fromCharCode(...chunk)).join('')));
      });
      stream.resume();
    });
  }
  const raw = packed ? await read(entry, 'string') : await file.text();
  if (raw.length > limit) throw new Error('网页文件过大');
  const edition = await matchingEdition(raw);
  if (edition) {
    const { loadReference } = await import('./library');
    return loadReference(edition);
  }
  const doc = parse(raw);
  const locate = (ref: string, base: string) => {
    if (/^(?:\w+:|\/\/)/.test(ref)) throw new Error('需要离线资源，无法加载 ' + ref.slice(0,80));
    return decodeURIComponent(new URL(ref, 'https://local.invalid/' + base).pathname.slice(1));
  };
  let available = limit - raw.length;
  async function asset(ref: string, base: string) {
    if (/^(data:|#)/i.test(ref)) return ref;
    const path = locate(ref, base);
    const mime = types[path.split('.').pop()!.toLowerCase()];
    if (!mime) throw new Error('不支持该资源 ' + path.slice(0,80));
    const data = 'data:' + mime + ';base64,' + await read(path, 'base64');
    available -= data.length;
    if (available < 0) throw new Error('网页资源总量超过限制');
    return data;
  }
  async function css(text: string, base: string) {
    if (/@import\b/i.test(text)) throw new Error('请先合并 CSS 中的 @import');
    let result = '', offset = 0;
    for (const m of text.matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/gi)) {
      result += text.slice(offset, m.index) + 'url("' + await asset(m[2], base) + '")';
      offset = m.index! + m[0].length;
    }
    return result + text.slice(offset);
  }
  for (const e of doc.querySelectorAll('style')) e.textContent = await css(e.textContent, entry);
  for (const e of doc.querySelectorAll('[style]')) e.setAttribute('style', await css(e.getAttribute('style')!, entry));
  for (const e of doc.querySelectorAll('link[rel=stylesheet]')) {
    const path = locate(e.getAttribute('href')!, entry);
    const style = doc.createElement('style');
    style.textContent = (await css(await read(path, 'string'), path)).replace(/<\/style/gi, '<\\/style');
    e.replaceWith(style);
  }
  for (const e of doc.querySelectorAll('script[src]')) {
    const path = locate(e.getAttribute('src')!, entry);
    e.removeAttribute('src');
    e.textContent = (await read(path,'string')).replace(/<\/script/gi, '<\\/script');
  }
  for (const e of doc.querySelectorAll('img[src]')) {
    e.setAttribute('src', await asset(e.getAttribute('src')!, entry));
    e.removeAttribute('srcset');
  }
  return sourceMaterial(doc.documentElement.outerHTML, doc.title || file.name.replace(/\.[^.]+$/, ''));
}

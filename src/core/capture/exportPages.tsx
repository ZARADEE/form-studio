import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import JSZip from 'jszip';
import { jsPDF } from 'jspdf';
import { ProjectRenderer, breakpointFor, effectiveStyle } from '../renderer/ProjectRenderer';
import rendererStyles from '../renderer/renderer.css?raw';
import type { ProjectDocument } from '../schema/project';
import { capturePage, safeFilename } from './capture';

export async function exportPages(project: ProjectDocument, width: number, time: number, format: 'pages' | 'long' | 'pdf', progress?: (value: string) => void) {
  const snapshot = structuredClone(project);
  const iframe = document.createElement('iframe'); iframe.title = '项目导出画布';
  Object.assign(iframe.style, { position: 'fixed', left: '-30000px', top: '0', width: `${width}px`, border: '0' });
  const loaded = new Promise<void>(resolve => { iframe.onload = () => resolve(); });
  iframe.srcdoc = '<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0"><div id="export-root"></div></body></html>';
  document.body.append(iframe); await loaded;
  const doc = iframe.contentDocument!;
  const style = doc.createElement('style'); style.textContent = rendererStyles; doc.head.append(style);
  const root = createRoot(doc.getElementById('export-root')!);
  const images: { name: string; blob: Blob; width: number; height: number }[] = [];
  try {
    for (const [index, page] of snapshot.pages.entries()) {
      progress?.(`正在渲染 ${index + 1}/${snapshot.pages.length} · ${page.name}`);
      const height = Number(effectiveStyle(snapshot.nodes[page.rootNodeId], breakpointFor(snapshot, width)).height) || 820;
      iframe.height = String(height);
      flushSync(() => root.render(<ProjectRenderer key={page.id} project={snapshot} pageId={page.id} width={width} time={time} />));
      const start = performance.now();
      while (doc.querySelector('.shader-loading, .source-loading')) {
        if (performance.now() - start > 30000) throw new Error('导出组件加载超时');
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      const element = doc.querySelector<HTMLElement>('.design-page')!;
      const blob = await capturePage(element, time);
      images.push({ name: `${String(index + 1).padStart(2, '0')}-${safeFilename(page.name)}.png`, blob, width: element.offsetWidth, height: element.offsetHeight });
    }
  } finally { root.unmount(); iframe.remove(); }
  progress?.('正在整理导出文件…');
  if (format === 'pages') {
    const zip = new JSZip();
    for (const image of images) zip.file(image.name, await image.blob.arrayBuffer());
    zip.file('export.json', JSON.stringify({ project: snapshot.name, revision: snapshot.revision, width, time, pages: images.map(i => ({ file: i.name, width: i.width, height: i.height })) }, null, 2));
    return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  }
  const decode = async (blob: Blob) => {
    const url = URL.createObjectURL(blob); const image = new Image(); image.src = url;
    try { await image.decode(); return image; } finally { URL.revokeObjectURL(url); }
  };
  if (format === 'pdf') {
    let pdf: jsPDF | undefined;
    for (const image of images) {
      const size: [number, number] = [image.width * 0.75, image.height * 0.75];
      const orientation = size[0] > size[1] ? 'landscape' : 'portrait';
      if (!pdf) pdf = new jsPDF({ orientation, unit: 'pt', format: size, compress: true });
      else pdf.addPage(size, orientation);
      pdf.addImage(new Uint8Array(await image.blob.arrayBuffer()), 'PNG', 0, 0, size[0], size[1], undefined, 'FAST');
    }
    pdf!.setProperties({ title: snapshot.name, creator: '形构 FORM' }); return pdf!.output('blob');
  }
  const height = images.reduce((sum, image) => sum + image.height, 0);
  if (height > 16384 || width * height > 32_000_000) throw new Error('拼接尺寸超过单张长图上限，请使用全部页面 PNG 或 PDF');
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const context = canvas.getContext('2d')!; let top = 0;
  for (const image of images) { context.drawImage(await decode(image.blob), 0, top); top += image.height; }
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('长图生成失败')), 'image/png'));
}

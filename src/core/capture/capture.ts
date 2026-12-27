import { toBlob } from 'html-to-image';
import '../platform/desktop';
import type { SourceElement } from '../effects/SourceView';

const frame = (view: Window) => new Promise<void>(resolve => view.requestAnimationFrame(() => resolve()));

export async function capturePage(element: HTMLElement, time: number, pixelRatio = 1) {
  const width = element.offsetWidth * pixelRatio;
  const height = element.offsetHeight * pixelRatio;
  if (width > 16384 || height > 16384 || width * height > 32_000_000) throw new Error('当前画布超过单张图片导出上限，请先减小画布尺寸');
  const doc = element.ownerDocument;
  const view = doc.defaultView!;
  await doc.fonts.ready;
  await Promise.all([...element.querySelectorAll('img')].map(image => image.decode()));
  // Canvas fallback children exist in the DOM even when WebGL is available.
  if ([...element.querySelectorAll('.shader-error')].some(error => error.getClientRects().length > 0)) throw new Error('WebGL 尚未就绪，无法导出完整效果图');
  const started = performance.now();
  // A canvas only becomes ready after its requested time has actually been rendered.
  while ([...element.querySelectorAll('.form-shader')].some(shader => {
    const canvas = shader.querySelector('canvas');
    return !canvas || Number(canvas.dataset.shaderTime) !== time;
  })) {
    if (performance.now() - started > 10000) throw new Error('Shader 渲染超时，请稍后重试');
    await frame(view);
  }
  await frame(view); await frame(view);
  const sources = [...element.querySelectorAll<SourceElement>('.form-source')];
  const replacements: { frame: HTMLIFrameElement; image: HTMLImageElement; visibility: string }[] = [];
  element.setAttribute('data-capturing', 'true');
  try {
    for (const source of sources) {
      const start = performance.now();
      while (source.dataset.sourceReady !== 'true') {
        if (source.querySelector('.source-error') || performance.now() - start > 25000) throw new Error('高级素材尚未准备好');
        await frame(view);
      }
      if (!source.formCapture) throw new Error('高级素材没有截图适配器');
      const data = await source.formCapture();
      const iframe = source.querySelector('iframe')!;
      const image = doc.createElement('img'); image.src = data; await image.decode();
      Object.assign(image.style, { position: 'absolute', inset: '0', width: '100%', height: '100%' });
      replacements.push({ frame: iframe, image, visibility: iframe.style.visibility });
      iframe.style.visibility = 'hidden'; source.append(image);
    }
    const blob = await toBlob(element, {
      pixelRatio, width: element.offsetWidth, height: element.offsetHeight,
      cacheBust: false, skipFonts: true,
      filter: node => !(node instanceof view.Element && (node as Element).matches('.moveable-control-box, .form-source > iframe')),
    });
    if (!blob) throw new Error('浏览器未能生成图片');
    return blob;
  } finally { replacements.forEach(r => { r.frame.style.visibility = r.visibility; r.image.remove(); }); element.removeAttribute('data-capturing'); }
}

export async function downloadBlob(blob: Blob, filename: string): Promise<boolean> {
  if (window.formDesktop) {
    const result = await window.formDesktop.save({ name: filename, data: new Uint8Array(await blob.arrayBuffer()) });
    return !result.canceled;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a'); link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return true;
}

export function safeFilename(name: string) { return name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '-').slice(0, 100) || 'project'; }

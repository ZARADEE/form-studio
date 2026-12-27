import { toPng } from 'html-to-image';
import { elementEditor } from './element-editor.js';

// Runs only inside the opaque, sandboxed material frame.
(() => {
  const nonce = document.currentScript.dataset.nonce;
  const send = payload => parent.postMessage({ channel: 'form-source', nonce, ...payload }, '*');
  const elements=elementEditor(send);
  const raf = requestAnimationFrame.bind(window);
  const pending = new Set();
  const copies = new Map();
  const decode = HTMLImageElement.prototype.decode;
  HTMLImageElement.prototype.decode = function () {
    const promise = decode.call(this); pending.add(promise);
    promise.finally(() => pending.delete(promise)).catch(() => {}); return promise;
  };
  const tick = () => new Promise(resolve => raf(resolve));
  addEventListener('message', async event => {
    if ((event.source !== parent && event.source !== top) || event.data?.channel !== 'form-source' || event.data.nonce !== nonce) return;
    const { kind, requestId } = event.data;
    if (kind === 'update') {
      elements.update(!!event.data.inspecting,event.data.patches);
      for (const [key, value] of Object.entries(event.data.variables || {})) {
        if (/^copy-\d+$/.test(key) && typeof value === 'string') {
          if (copies.get(key) === value) continue;
          copies.set(key, value);
          const target = document.querySelector('[data-form-copy="' + key + '"]');
          if (target && target.textContent !== value) target.textContent = value;
        }
        if (/^--[\w-]+$/.test(key) && typeof value === 'string') {
          document.documentElement.style.setProperty(key, value);
          const root = document.querySelector('#vx'); root?.style.setProperty(key, value);
        }
      }
    }
    if (kind === 'capture') {
      elements.hide();
      const animations = document.getAnimations().filter(a => a.playState === 'running');
      try {
        send({ kind: 'stage', stage: '等待字体与图片' });
        await document.fonts.ready; await Promise.allSettled([...pending]);
        send({ kind: 'stage', stage: '等待渲染帧' });
        await tick(); await tick();
        window.__formCapturing = true; animations.forEach(a => a.pause());
        send({ kind: 'stage', stage: '序列化画面' });
        const data = await toPng(document.body, { width: innerWidth, height: innerHeight, pixelRatio: 1, skipFonts: false, style: { height: `${innerHeight}px`, overflow: 'hidden', margin: '0' } });
        send({ kind: 'snapshot', requestId, data });
      } catch (error) { send({ kind: 'snapshot', requestId, error: String(error) }); }
      finally { elements.position(); window.__formCapturing = false; animations.forEach(a => a.play()); }
    }
  });
  addEventListener('load', async () => {
    await document.fonts.ready; await Promise.allSettled([...pending]);
    await tick(); await tick(); send({ kind: 'ready' });
  });
  // Surface failures so a blank frame is never reported as a successful capture.
  addEventListener('error', event => send({ kind: 'error', error: event.message }));
})();

import { useEffect, useRef, useState } from 'react';
import adapter from './source-adapter.bundle.js?raw';
import type {} from '../platform/desktop';

export type SourceElement = HTMLDivElement & { formCapture?: () => Promise<string> };

export function SourceView({ inspecting, patches, html, variables, time, editing, name }: { inspecting?: boolean; patches: string; html: string; variables: string; time: number; editing?: boolean; name: string }) {
  const host = useRef<SourceElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [source, setSource] = useState<{ url?: string; html?: string }>({});
  const [error, setError] = useState('');
  const nonce = useRef(crypto.randomUUID());
  const current = useRef({ time, variables, inspecting, patches }); current.current = { time, variables, inspecting, patches };
  const send = () => {
    let values = {}; try { values = JSON.parse(current.current.variables); } catch { /* Invalid partial edits keep the previous design. */ }
    frame.current?.contentWindow?.postMessage({ channel: 'form-source', nonce: nonce.current, kind: 'update', inspecting:current.current.inspecting, patches:current.current.patches, time: current.current.time, variables: values }, '*');
  };
  useEffect(() => {
    let disposed = false; let mounted: string | undefined;
    if (host.current) host.current.dataset.sourceReady = 'false';
    const token = nonce.current;
    // Content cannot read the parent, navigate it, access desktop APIs, or make network requests.
    const policy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">`;
    const injection = `${policy}<script data-nonce="${token}">${adapter.replaceAll('</script', '<\\/script')}</script>`;
    const prepared = html.replace(/<head([^>]*)>/i, head => `${head}${injection}`);
    setError('');
    const bridge = window.formDesktop;
    if (bridge) bridge.mountSource(prepared).then(url => { mounted = url; if (disposed) void bridge.releaseSource(url); else setSource({ url }); }, e => { if (!disposed) setError(String(e)); });
    else setSource({ html: prepared });
    return () => { disposed = true; if (mounted) void bridge?.releaseSource(mounted); };
  }, [html]);
  useEffect(send, [time, variables, source, inspecting, patches]);
  useEffect(() => {
    const element = host.current!;
    const view = element.ownerDocument.defaultView!;
    const requests = new Map<string, { resolve: (value: string) => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> }>();
    const listener = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.data?.channel !== 'form-source' || event.data.nonce !== nonce.current) return;
      if (event.data.kind === 'ready') { element.dataset.sourceReady = 'true'; send(); }
      if (event.data.kind==='element' && current.current.inspecting) {
        const msg=event.data.detail;
        if (msg && (msg.action==='leave' || /^el-\d+$/.test(msg.key))) {
          const detail = { action:msg.action, key:String(msg.key), tag:String(msg.tag).slice(0,24), copy:/^copy-\d+$/.test(msg.copy)?msg.copy:undefined,
            text:typeof msg.text==='string'?msg.text.slice(0,500):undefined,
            x:msg.x,y:msg.y,width:msg.width,height:msg.height,
            styles:Object.fromEntries(Object.entries(msg.styles ?? {}).filter(([,v])=>typeof v==='string').slice(0,16)) };
          element.dispatchEvent(new CustomEvent('form-element',{detail}));
        }
      }
      if (event.data.kind === 'stage') element.dataset.captureStage = event.data.stage;
      if (event.data.kind === 'error') setError(event.data.error);
      if (event.data.kind === 'snapshot') {
        const request = requests.get(event.data.requestId); if (!request) return;
        clearTimeout(request.timer); requests.delete(event.data.requestId);
        if (event.data.error) request.reject(new Error(event.data.error)); else request.resolve(event.data.data);
      }
    };
    view.addEventListener('message', listener);
    element.formCapture = () => new Promise((resolve, reject) => {
      const requestId = crypto.randomUUID();
      const timer = setTimeout(() => { requests.delete(requestId); reject(new Error(`高级素材截图超时：${element.dataset.captureStage ?? '请求未送达'}`)); }, 25000);
      requests.set(requestId, { resolve, reject, timer });
      send(); frame.current?.contentWindow?.postMessage({ channel: 'form-source', nonce: nonce.current, kind: 'capture', requestId }, '*');
    });
    return () => { view.removeEventListener('message', listener); delete element.formCapture; requests.forEach(r => { clearTimeout(r.timer); r.reject(new Error('素材已关闭')); }); };
  }, []);
  return <div ref={host} className="form-source" data-source-ready="false" style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
    <iframe ref={frame} title={`${name} 高级素材`} sandbox="allow-scripts" src={source.url} srcDoc={source.html} onLoad={send}
      style={{ width: '100%', height: '100%', border: 0, display: 'block', pointerEvents: editing && !inspecting ? 'none' : 'auto' }} />
    {error && <div className="source-error" style={{ position: 'absolute', inset: 0, padding: 20, background: '#301d1d', color: '#ffdede' }}>素材加载失败：{error}</div>}
  </div>;
}

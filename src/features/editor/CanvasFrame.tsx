import { movable, nudge, place, resize } from './geometry';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Moveable from 'react-moveable';
import { flushSave, useStudio } from '../../app/store';
import { ProjectRenderer, effectiveStyle } from '../../core/renderer/ProjectRenderer';
import rendererStyles from '../../core/renderer/renderer.css?raw';
import { parseWebPatches } from './WebInspector';
import { componentTypes, parentOf, type ComponentType } from '../../core/schema/project';

export function CanvasFrame({ width, zoom, time, preview = false, onReady }: { width: number; zoom: number; time: number; preview?: boolean; onReady: (doc: Document) => void }) {
  const { project, pageId, selectedId,extraIds,toggleLayer,select, commit, workshop, inside, hoverId, addNode, addMaterial, moveNode, breakpoint } = useStudio();
  const [dropError, setDropError] = useState('');
  const [doc, setDoc] = useState<Document | null>(null);
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const moveable = useRef<Moveable>(null);
  const dragStart = useRef({ x: 0, y: 0 });
  const didDrag = useRef(false);
  const node = project?.nodes[selectedId ?? ''];
  const parent = project && node ? parentOf(project, node.id) : undefined;
  const isFree = !!node && movable(parent,node,breakpoint);
  const [writing,setWriting] = useState<{id:string;box:DOMRect}|null>(null);
  const [measurement,setMeasurement] = useState('');
  const inspecting = inside?.nodeId === node?.id && !!inside;
  const page = project!.pages.find(p => p.id === pageId) ?? project!.pages[0];
  const root = project!.nodes[page.rootNodeId];
  const height = Number(effectiveStyle(root, breakpoint).height) || 820;

  useEffect(() => {
    const element = doc?.querySelector<HTMLElement>(`[data-node-id="${selectedId}"]`) ?? null;
    setTarget(element);
    const frame = requestAnimationFrame(() => moveable.current?.updateRect());
    return () => cancelAnimationFrame(frame);
  }, [doc, selectedId, project, breakpoint]);

  useEffect(() => {
    if (!doc || preview) return;
    const keydown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement)?.tagName;
      if (tag === 'TEXTAREA' && writing) return;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const state = useStudio.getState();
      if (state.inside) { if (event.key==='Escape') state.setInside(null); return; }
      const n=state.project?.nodes[state.selectedId ?? ''];
      if((event.ctrlKey || event.metaKey) && event.key.toLowerCase()==='g') {
        event.preventDefault(); if(event.shiftKey && n?.props.formGroup) state.separate(); else state.combine(doc); return;
      }
      const delta:Record<string, number[]>={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
      if(n && state.project && !n.locked && delta[event.key] && movable(parentOf(state.project,n.id),n,state.breakpoint)){
        event.preventDefault();
        const [dx,dy]=delta[event.key]; const amount=event.shiftKey?10:1;
        state.commit(p=>nudge(p,p.nodes[n.id],state.breakpoint,dx*amount,dy*amount));
      }
      if(n && (event.ctrlKey || event.metaKey) && event.key.toLowerCase()==='d') {
        event.preventDefault(); state.duplicateNode(n.id);
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); void flushSave().catch(() => {}); return; }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); event.shiftKey ? state.redo() : state.undo(); }
      if ((event.key === 'Delete' || event.key === 'Backspace') && state.selectedId) { event.preventDefault(); state.removeNode(state.selectedId); }
      if (event.key === 'Escape') state.select(null);
    };
    doc.addEventListener('keydown', keydown); return () => doc.removeEventListener('keydown', keydown);
  }, [doc, preview,writing]);

  useEffect(()=>{ setWriting(null); setMeasurement(''); },[pageId,breakpoint]);
  useEffect(()=>{
    if (!doc || preview || !inspecting || !node) return;
    const host=doc.querySelector<HTMLElement>('[data-node-id="'+node.id+'"] .form-source');
    if (!host) return;
    function receive(event:Event) {
      const detail = (event as CustomEvent).detail;
      const state = useStudio.getState();
      if (!state.inside || state.inside.nodeId!==node!.id) return;
      if (detail.action==='choose') state.setInside({...detail, nodeId:node!.id});
      if (detail.action==='leave') state.setInside(null);
      if (detail.action==='drag' && detail.key===state.inside.key) {
        const change:Record<string,number> = {};
        for(const k of ['x','y','width','height']) if (Number.isFinite(detail[k])) change[k]=Math.round(detail[k]);
        state.commit(p=>{
          const item=p.nodes[node!.id];
          const patches=parseWebPatches(String(item.props.patches ?? '{}'));
          patches[detail.key]={...patches[detail.key],...change};
          item.props.patches=JSON.stringify(patches);
        });
      }
    }
    host.addEventListener('form-element',receive);
    return ()=>host.removeEventListener('form-element',receive);
  },[doc,preview,inspecting,node?.id]);

  const persistStyle = (values: Record<string, string | number>, placement?: { x: number; y: number }) => {
    if (!node) return;
    commit(p=>{
      const n=p.nodes[node.id];
      if (values.width !== undefined) resize(n,breakpoint,Number(values.width),Number(values.height));
      if (placement) place(n,breakpoint,placement.x,placement.y);
    });
    setMeasurement('');
  };

  return <div className={workshop?"canvas-frame-space work-area":"canvas-frame-space"} style={{ width: width * zoom, height: height * zoom }}>
    <iframe className="canvas-frame" title={preview ? '页面预览' : '设计画布'} width={width} height={height}
      style={{ transform: `scale(${zoom})` }}
      srcDoc="<!doctype html><html lang='zh-CN'><head><meta charset='UTF-8'><style>html,body{margin:0;padding:0;overflow:hidden;}body{min-height:100vh;}</style></head><body></body></html>"
      onLoad={event => { const nextDoc = event.currentTarget.contentDocument; if (nextDoc) { setDoc(nextDoc); onReady(nextDoc); } }} />
    {doc && createPortal(<>
      <style>{rendererStyles}</style>
      <style>{`.moveable-control-box{z-index:9999!important;--moveable-color:#476be2!important}.moveable-line{height:1.5px!important}.moveable-control{width:${10/zoom}px!important;height:${10/zoom}px!important;margin-left:${-5/zoom}px!important;margin-top:${-5/zoom}px!important;border-radius:2px!important;background:white!important;border:1.5px solid #476be2!important}.design-page.is-editing .design-node.is-selected{outline-color:#476be2}.is-editing .form-button{white-space:pre-line}.is-editing .form-text{user-select:none}.design-page[data-capturing] .design-node{outline:none!important}`}</style>
      <div onDoubleClick={e=>{
        if(preview || inside)return;
        const el=(e.target as HTMLElement).closest<HTMLElement>('[data-node-id]');
        const n=project?.nodes[el?.dataset.nodeId ?? ''];
        if(!n || !el || n.locked || !['text','button'].includes(n.component.type))return;
        select(n.id); setWriting({id:n.id,box:el.getBoundingClientRect()});
      }} onDragOver={e => { if (!preview) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } }}
        onDrop={event => {
          if (preview || !project || workshop?.kind==="preset") return;
          event.preventDefault();
          const element = (event.target as HTMLElement).closest<HTMLElement>('[data-node-id]');
          let targetNode = project.nodes[element?.dataset.nodeId ?? root.id];
          if (targetNode?.component.type !== 'container') targetNode = parentOf(project, targetNode.id) ?? root;
          const targetElement = doc.querySelector<HTMLElement>(`[data-node-id="${targetNode.id}"]`)!;
          const rect = targetElement.getBoundingClientRect();
          const type = event.dataTransfer.getData('application/x-form-component');
          const nodeId = event.dataTransfer.getData('application/x-form-node');
          const materialId = event.dataTransfer.getData('application/x-form-material');
          if (componentTypes.includes(type as ComponentType)) addNode(type as ComponentType, targetNode.id, Math.max(0, event.clientX - rect.left), Math.max(0, event.clientY - rect.top));
          else if (nodeId && !project.nodes[nodeId]?.locked) {
            moveNode(nodeId,targetNode.id);
            const next=useStudio.getState().project!;
            if(targetNode.container==='free' && parentOf(next,nodeId)?.id===targetNode.id) {
              commit(p=>place(p.nodes[nodeId],breakpoint,Math.round(event.clientX-rect.left),Math.round(event.clientY-rect.top)));
            }
          }
          else if (materialId) { setDropError(''); void addMaterial(materialId, targetNode.id, Math.max(0, event.clientX - rect.left), Math.max(0, event.clientY - rect.top)).catch(error => setDropError(String(error))); }
        }}>
        <ProjectRenderer hoverId={preview?null:hoverId} inspectingId={preview ? undefined : inside?.nodeId} project={project!} pageId={page.id} width={width} time={time} editing={!preview} selectedId={selectedId}
          extraIds={preview?undefined:extraIds} onSelect={(id,shift) => {
            if (!didDrag.current && !preview) {
              if (shift) toggleLayer(id);
              else select(workshop && id===root.id?root.children[0]:id);
            }
          }}
          onNavigate={id => useStudio.getState().setPage(id)} />
      </div>
      {dropError && <div role="alert" className="error-panel">素材插入失败：{dropError}</div>}
      {writing && node && writing.id===node.id && <textarea aria-label="画布文字" className="inline-copy"
        ref={el=>{if(el && !el.dataset.focused){el.dataset.focused="yes";el.focus();el.select();}}}
        style={{position:'absolute',zIndex:10000,left:Math.max(0,Math.min(writing.box.x,width-210)),top:Math.max(0,Math.min(writing.box.y,height-76)),boxSizing:'border-box',width:Math.max(210,writing.box.width),height:Math.max(66,writing.box.height),fontSize:Math.max(18,Number(effectiveStyle(node,breakpoint).fontSize)||16),fontFamily:'inherit',border:'2px solid #476be2',background:'#fff',color:'#15161a',outline:'none',resize:'none'}}
        defaultValue={String(node.props.text ?? '')} onBlur={e=>{
          const value=e.currentTarget.value;
          if(!e.currentTarget.dataset.cancel && value!==node.props.text)commit(p=>{p.nodes[node.id].props.text=value;});
          setWriting(null);
        }} onKeyDown={e=>{
          e.stopPropagation();
          if(e.nativeEvent.isComposing)return;
          if(e.key==='Escape'){e.currentTarget.dataset.cancel='1';e.currentTarget.blur();}
          if(e.key==='Enter' && !e.shiftKey){e.preventDefault();e.currentTarget.blur();}
        }}/>}
      {measurement && <div style={{position:'fixed',left:10,top:10,zIndex:10001,pointerEvents:'none',background:'#345ad9',padding:'4px 9px',fontSize:14/zoom,color:'#fff',fontFamily:'sans-serif',borderRadius:4}}>{measurement}</div>}
      {!preview && !extraIds.length && !writing && !inspecting && node && target && target.dataset.nodeId===node.id && parent && !node.locked && <Moveable ref={moveable} target={target}
        draggable={isFree} renderDirections={isFree?['nw','n','ne','e','se','s','sw','w']:['e','se','s']} resizable origin={false} snappable snapGap snapThreshold={6}
        elementGuidelines={Array.from(doc.querySelectorAll<HTMLElement>('[data-node-id]')).filter(el => el !== target && el.parentElement === target.parentElement)}
        onDragStart={event => {
          if (event.inputEvent.shiftKey) return false;
          didDrag.current = false;
          dragStart.current = { x: parseFloat(target.style.left) || 0, y: parseFloat(target.style.top) || 0 };
        }}
        onDrag={({ target, beforeTranslate }) => {
          didDrag.current = true;
          (target as HTMLElement).style.left = `${Math.round(dragStart.current.x + beforeTranslate[0])}px`;
          (target as HTMLElement).style.top = `${Math.round(dragStart.current.y + beforeTranslate[1])}px`;
          setMeasurement('X '+target.style.left+'   Y '+target.style.top);
        }}
        onDragEnd={({ lastEvent }) => {
          setMeasurement('');
          if (lastEvent) persistStyle({}, { x: parseFloat(target.style.left), y: parseFloat(target.style.top) });
          setTimeout(() => { didDrag.current = false; }, 0);
        }}
        onResize={({ target, width, height, drag }) => {
          setMeasurement(Math.round(width)+' × '+Math.round(height));
          if (target.style.flex) target.style.flex='none';
          if (parseFloat(target.style.minHeight)>height) target.style.minHeight='0';
          Object.assign((target as HTMLElement).style, { width: `${Math.round(width)}px`, height: `${Math.round(height)}px` });
          if (isFree) { target.style.left = `${Math.round(drag.left)}px`; target.style.top = `${Math.round(drag.top)}px`; }
        }}
        onResizeEnd={({ lastEvent }) => {
          setMeasurement('');
          if (!lastEvent) return;
          persistStyle({ width: parseFloat(target.style.width), height: parseFloat(target.style.height) }, isFree ? { x: parseFloat(target.style.left), y: parseFloat(target.style.top) } : undefined);
        }} />}
    </>, doc.body)}
  </div>;
}

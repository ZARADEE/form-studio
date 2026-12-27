import { LayerTools } from './LayerTools';
import { WorkshopHeader } from './WorkshopHeader';
import { effectiveStyle } from '../../core/renderer/ProjectRenderer';
import { parentOf } from '../../core/schema/project';
import { ArrowLeft, ArrowUpRight, Box, Braces, Check, ChevronDown, ChevronRight, Code2, Download, Eye, EyeOff, FileArchive, FileImage, Frame, GripVertical, Image, Layers, LockKeyhole, Monitor, MousePointer2, Pause, Play, Plus, Redo2, Search, Smartphone, Sparkles, Square, Tablet, Type, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSave, useStudio } from '../../app/store';
import { Brand, IconButton, Modal, type Notify } from '../../components/ui';
import { materials } from '../../core/registry/materials';
import { usePlayback } from '../../core/runtime/usePlayback';
import { capturePage, downloadBlob, safeFilename } from '../../core/capture/capture';
import { exportDesignProject, exportReactProject } from '../../core/generators/exportProject';
import { CanvasFrame } from './CanvasFrame';
import { Inspector } from './Inspector';
import { referenceMaterials } from '../../core/registry/library';

const componentIcons = { container: Frame, text: Type, image: Image, button: Square, shader: Sparkles, source: Braces };

function Layer({ id, depth = 0 }: { id: string; depth?: number }) {
  const { project, selectedId,extraIds,toggleLayer,select, updateNode, moveNode } = useStudio();
  const [collapsed, setCollapsed] = useState(false);
  const [drop,setDrop] = useState<'before'|'inside'|'after'>();
  const parent = parentOf(project!,id);
  const node = project!.nodes[id]; const Icon = componentIcons[node.component.type];
  return <div className="layer-group">
    <div data-drop={drop} className={`layer-row ${selectedId === id || extraIds.includes(id) ? 'selected' : ''} ${node.hidden ? 'layer-hidden' : ''}`} style={{ paddingLeft: 8 + depth * 13 }}
      draggable={depth > 0} onDragStart={e => { e.stopPropagation(); e.dataTransfer.setData('application/x-form-node', id); }}
      onDragOver={e=>{
        if (!e.dataTransfer.types.includes('application/x-form-node')) return;
        e.preventDefault();e.stopPropagation();
        const r=e.currentTarget.getBoundingClientRect();
        const pos=(e.clientY-r.y)/r.height;
        setDrop(node.component.type==='container' && (depth===0 || (pos>.25 && pos<.75)) ? 'inside' : pos<.5?'before':'after');
      }} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setDrop(undefined);}}
      onDrop={e=>{
        e.preventDefault(); e.stopPropagation(); setDrop(undefined);
        const source=e.dataTransfer.getData('application/x-form-node');
        if(!source || source===id) return;
        if(drop==='inside'){moveNode(source,id);setCollapsed(false);}
        else if(parent && depth>0){
          const index=parent.children.filter(k=>k!==source).indexOf(id);
          moveNode(source,parent.id,index+(drop==='after'?1:0));
        }
      }}>
      <button className="layer-collapse" aria-label={`${collapsed ? '展开' : '收起'} ${node.name}`} onClick={() => setCollapsed(!collapsed)}>{node.children.length ? collapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} /> : null}</button>
      <button className="layer-select" onClick={e => e.shiftKey?toggleLayer(id):select(id)} aria-label={`选择图层 ${node.name}`}><Icon size={13} /><span>{node.name}</span>{node.locked && <LockKeyhole size={10} />}</button>
      <button className="layer-visibility" aria-label={`${node.hidden ? '显示' : '隐藏'} ${node.name}`} onClick={() => updateNode(id, { hidden: !node.hidden })}>{node.hidden ? <EyeOff size={12} /> : <Eye size={12} />}</button>
    </div>
    {!collapsed && node.children.map(child => <Layer key={child} id={child} depth={depth + 1} />)}
  </div>;
}

function Sidebar() {
  const { project, workshop, pageId, setPage, addPage, addNode, addMaterial, library, commit } = useStudio();
  const [materialError, setMaterialError] = useState('');
  const [tab, setTab] = useState<'materials' | 'layers' | 'pages'>(workshop ? 'layers' : 'materials');
  const [query, setQuery] = useState('');
  const page = project!.pages.find(p => p.id === pageId) ?? project!.pages[0];
  return <aside className="editor-sidebar"><div className="sidebar-tabs"><button className={tab === 'materials' ? 'active' : ''} onClick={() => setTab('materials')}><Box size={14} />素材</button><button className={tab === 'layers' ? 'active' : ''} onClick={() => setTab('layers')}><Layers size={14} />图层</button>{!workshop && <button className={tab === 'pages' ? 'active' : ''} onClick={() => setTab('pages')}>页面 <span>{project!.pages.length}</span></button>}</div>
    {workshop ? <div className="design-insert">
      {workshop.kind !== 'preset' ? <><strong>添加图层</strong><div>{materials.filter(m=>m.type!=='source').map(m=>{
        const Icon=componentIcons[m.type];
        return <button title={m.name} aria-label={'添加'+m.name} key={m.type} draggable onDragStart={e=>e.dataTransfer.setData('application/x-form-component',m.type)} onClick={()=>addNode(m.type)}><Icon size={18}/>{m.name.slice(0,2)}</button>;
      })}</div></> : <p>修改示例外观后，可将样式应用到其他图层。</p>}
    </div> : <div className="sidebar-page-select"><select aria-label="当前页面" value={page.id} onChange={e => setPage(e.target.value)}>{project!.pages.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select><IconButton icon={Plus} label="新增页面" onClick={addPage} /></div>}
    {tab === 'materials' ? <><div className="sidebar-search"><Search size={13} /><input aria-label="搜索素材" placeholder="搜索组件…" value={query} onChange={e => setQuery(e.target.value)} /></div><div className="sidebar-section-title">基础组件<span>{(materials.length - 1).toString().padStart(2, '0')}</span></div><div className="editor-materials">{materials.filter(m => m.type !== 'source' && (m.name.includes(query) || m.en.toLowerCase().includes(query.toLowerCase()))).map(material => {
      const Icon = componentIcons[material.type];
      return <button key={material.type} className="editor-material" draggable onDragStart={e => { e.dataTransfer.setData('application/x-form-component', material.type); e.dataTransfer.effectAllowed = 'copy'; }} onClick={() => addNode(material.type)}><div className={`material-glyph glyph-${material.type}`}><Icon size={24} strokeWidth={1} /></div><div><strong>{material.name}</strong><small>{material.description}</small></div><GripVertical size={13} /></button>;
    })}</div><div className="sidebar-section-title">我的素材与参考<span>{referenceMaterials.length + library.length}</span></div><div className="saved-material-list">{[...library, ...referenceMaterials].filter(m => m.name.toLowerCase().includes(query.toLowerCase())).map(m => <button key={m.id} draggable={m.kind !== 'preset'} onDragStart={e => e.dataTransfer.setData('application/x-form-material', m.id)} onClick={() => { setMaterialError(''); void addMaterial(m.id).catch(e => setMaterialError(String(e))); }}><span>{m.kind === 'preset' ? '◐' : m.kind === 'layout' ? '▦' : '▣'}</span><div><strong>{m.name}</strong><small>{m.kind === 'preset' ? '应用到选中组件' : m.description}</small></div><Plus size={12} /></button>)}</div>{materialError && <p className="error-panel">{materialError}</p>}<div className="sidebar-tip"><MousePointer2 size={16} /><p>拖动素材到画布<br /><span>也可以点击插入，再调整位置。</span></p></div><div className="sidebar-section-title layers-heading">页面结构<Layers size={12} /></div><div className="compact-layers"><Layer id={workshop ? project!.nodes[page.rootNodeId].children[0] : page.rootNodeId} /></div></> : tab === 'layers' ? <div className="full-layers"><div className="sidebar-section-title">图层结构<span>拖入容器嵌套</span></div><Layer id={workshop ? project!.nodes[page.rootNodeId].children[0] : page.rootNodeId} /></div> : <div className="pages-panel">{project!.pages.map((p, index) => <button className={p.id === page.id ? 'page-item active' : 'page-item'} key={p.id} onClick={() => setPage(p.id)}><span>{String(index + 1).padStart(2, '0')}</span><div><strong>{p.name}</strong><small>{p.route}</small></div><ArrowUpRight size={14} /></button>)}<div className="page-name-field"><label>页面名称<input aria-label="页面名称" value={page.name} onChange={e => commit(p => { p.pages.find(item => item.id === page.id)!.name = e.target.value; })} /></label><small>路由 {page.route}</small></div><button className="secondary-button full-width" onClick={addPage}><Plus size={13} />新增页面</button></div>}
    <div className="sidebar-bottom"><span className="status-dot" />设计由你掌控<span>FORM / 01</span></div>
  </aside>;
}

function Timeline({ time, seek, playing, setPlaying }: { time: number; seek: (time: number) => void; playing: boolean; setPlaying: (playing: boolean) => void }) {
  const { project, pageId, select, selectedId } = useStudio();
  const page=project!.pages.find(p=>p.id===pageId) ?? project!.pages[0];
  const tracks: import("../../core/schema/project").DesignNode[]=[];
  function visit(id:string) {
    const node=project!.nodes[id];
    if (node.hidden) return;
    if (node.motion.enabled || node.component.type==='shader') tracks.push(node);
    node.children.forEach(visit);
  }
  visit(page.rootNodeId);
  return <section className="timeline"><div className="timeline-head"><div><IconButton icon={playing ? Pause : Play} label={playing ? '暂停动画' : '播放动画'} onClick={() => setPlaying(!playing)} /><strong>动画预览</strong><span className="timeline-label">PREVIEW CLOCK</span></div><div><output aria-label="当前时间">{time.toFixed(2)}s</output><span className="muted">/ {project!.duration.toFixed(2)}s</span></div></div><div className="timeline-ruler"><span>0s</span><span>2s</span><span>4s</span><span>6s</span><span>8s</span></div><input className="timeline-seek" type="range" min={0} max={project!.duration} step={0.01} aria-label="预览时间" value={time} onChange={e => { setPlaying(false); seek(Number(e.target.value)); }} /><div className="timeline-tracks">{tracks.length ? tracks.map(node => <button key={node.id} className={`timeline-track ${selectedId === node.id ? 'selected' : ''}`} onClick={() => select(node.id)}><span><span className="track-dot" />{node.name}</span><div><span className={node.component.type === 'shader' ? 'track-bar shader-bar' : 'track-bar'} style={{ marginLeft:node.component.type==='shader'?0:Math.min(100,node.motion.delay/project!.duration*100)+'%',width: `${node.component.type === 'shader' ? 100 : Math.max(0,Math.min(node.motion.duration,project!.duration-node.motion.delay))/project!.duration * 100}%` }}>{node.component.type === 'shader' ? 'SHADER · TIME' : '浮动 · EASE IN OUT'}</span></div></button>) : <p className="timeline-empty">选择组件，在右侧启用动画后即可预览。</p>}</div></section>;
}

export function Editor({ notify }: { notify: Notify }) {
  const { project, workshop, pageId, close, breakpoint, zoom, past, future, undo, redo, savedRevision, saveError, commit } = useStudio();
  const clock = usePlayback(project!.duration);
  const [canvasDoc, setCanvasDoc] = useState<Document | null>(null);
  const onReady = useCallback((doc: Document) => setCanvasDoc(doc), []);
  const [exporting, setExporting] = useState(false);
  const [dark,setDark] = useState(false);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState('');
  const viewport = useRef<HTMLDivElement>(null);
  const page = project!.pages.find(p => p.id === pageId) ?? project!.pages[0];
  const width = project!.breakpoints.find(bp => bp.id === breakpoint)?.width ?? 1080;

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement).tagName;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); flushSave().then(() => notify(workshop?'草稿已保存到本地':'项目已保存到本地'), error => notify(`保存失败：${String(error)}`)); return; }
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if(preview || exporting)return;
      const state=useStudio.getState();
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); event.shiftKey ? redo() : undo();return; }
      if(!state.selectedId || state.inside)return;
      if((event.ctrlKey || event.metaKey) && event.key.toLowerCase()==='g') {
        event.preventDefault();
        if(event.shiftKey && state.project?.nodes[state.selectedId]?.props.formGroup) state.separate();
        else state.combine(canvasDoc);
      }
      if((event.ctrlKey || event.metaKey) && event.key.toLowerCase()==='d'){event.preventDefault();state.duplicateNode(state.selectedId);}
      if(event.key==='Delete')state.removeNode(state.selectedId);
    };
    window.addEventListener('keydown', handler); return () => window.removeEventListener('keydown', handler);
  }, [undo, redo, notify,preview,exporting,canvasDoc]);

  const runExport = async (kind: 'png' | 'react' | 'design' | 'pages' | 'pdf' | 'long') => {
    setBusy(kind); clock.setPlaying(false); clock.seek(clock.time);
    const snapshot = structuredClone(project!);
    try {
      let blob: Blob; let filename: string;
      if (kind === 'png') {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const element = canvasDoc?.querySelector<HTMLElement>('.design-page');
        if (!element) throw new Error('画布还未准备好');
        blob = await capturePage(element, clock.time); filename = `${safeFilename(snapshot.name)}-${safeFilename(page.name)}-${breakpoint}.png`;
      } else if (kind === 'pages' || kind === 'pdf' || kind === 'long') {
        const { exportPages } = await import('../../core/capture/exportPages');
        blob = await exportPages(snapshot, width, clock.time, kind); filename = `${safeFilename(snapshot.name)}-${kind}.${kind === 'pdf' ? 'pdf' : kind === 'pages' ? 'zip' : 'png'}`;
      } else if (kind === 'react') { blob = await exportReactProject(snapshot); filename = `${safeFilename(snapshot.name)}-react.zip`; }
      else { blob = await exportDesignProject(snapshot); filename = `${safeFilename(snapshot.name)}.form.zip`; }
      if (await downloadBlob(blob, filename)) notify(window.formDesktop ? '导出文件已保存' : '导出完成，文件已开始下载');
    } catch (error) { notify(`导出失败：${String(error)}`); } finally { setBusy(''); }
  };

  return <div className={workshop?'editor-layout designing':'editor-layout'}>{workshop ? <WorkshopHeader doc={canvasDoc} notify={notify} preview={()=>setPreview(true)}/> : <header className="editor-header"><div className="editor-header-left"><IconButton icon={ArrowLeft} label="返回项目库" onClick={async () => { try { await flushSave(); close(); } catch (error) { notify(`保存失败：${String(error)}`); } }} /><Brand small /><span className="header-divider" /><input className="project-name" aria-label="项目名称" value={project!.name} maxLength={100} onChange={e => { if (e.target.value.trim()) commit(p => { p.name = e.target.value; }); }} /><ChevronDown size={12} className="muted" /></div><div className="editor-header-right"><span className={`save-indicator ${saveError ? 'has-error' : ''}`} title={saveError}>{saveError ? '本地保存失败' : savedRevision >= project!.revision ? <><Check size={12} />已保存本地</> : '正在保存…'}</span><span className="header-divider" /><IconButton icon={Undo2} label="撤销" disabled={!past.length} onClick={undo} /><IconButton icon={Redo2} label="重做" disabled={!future.length} onClick={redo} /><button className="secondary-button preview-button" onClick={() => setPreview(true)}><Play size={13} />预览</button><button className="primary-button compact" onClick={() => setExporting(true)}><Download size={14} />导出<ChevronDown size={12} /></button></div></header>}
    <div className="editor-body"><Sidebar /><main className="editor-center"><div className="canvas-toolbar"><div className="canvas-breadcrumb"><Frame size={13} /><span>{workshop?'组件工坊':page.name}</span><ChevronRight size={11} /><span className="muted">{width} × {effectiveStyle(project!.nodes[page.rootNodeId],breakpoint).height ?? 'auto'}</span></div><div className="canvas-toolbar-right">{workshop && <button className="stage-theme" aria-label="切换工作区底色" aria-pressed={dark} onClick={()=>setDark(!dark)}>{dark?'深色底':'浅色底'}</button>}{!workshop && <div className="breakpoint-controls">{project!.breakpoints.map((bp, i) => <IconButton key={bp.id} icon={i === 0 ? Monitor : i === 1 ? Tablet : Smartphone} label={`${bp.name}断点`} active={breakpoint === bp.id} onClick={() => useStudio.setState({ breakpoint: bp.id })} />)}</div>}<span className="header-divider" /><select className="zoom-select" aria-label="画布缩放" value={zoom} onChange={e => useStudio.setState({ zoom: Number(e.target.value) })}>{[...new Set([0.35, 0.5, 0.65, 0.75, 1, 1.25, 1.5,zoom])].sort((a,b)=>a-b).map(value => <option key={value} value={value}>{Math.round(value * 100)}%</option>)}</select><button className="fit-button" onClick={() => { const available = (viewport.current?.clientWidth ?? 800) - 90; const next = Math.min(1, Math.max(0.2, Number((available / width).toFixed(2)))); useStudio.setState({ zoom: next }); }}>适应</button></div></div>
      <LayerTools notify={notify} doc={canvasDoc}/>
      <div className={dark?'canvas-workspace dark-work':'canvas-workspace'} ref={viewport}><div className="canvas-stage"><div className="artboard-caption"><span>{workshop ? project!.name : page.name + ' / ' + breakpoint.toUpperCase()}</span><span>{Math.round(zoom * 100)}%</span></div><CanvasFrame width={width} zoom={zoom} time={clock.time} onReady={onReady} /><div className="canvas-bottom-caption"><span>Shift 多选 · Ctrl G 组合 · 方向键微移 · 双击修改文字</span><span>{workshop?'仅保存组件内容':'FORM STUDIO'}</span></div></div></div>
      {!workshop && <Timeline {...clock} />}
    </main><Inspector canvasDoc={canvasDoc} notify={notify} /></div>
    {exporting && <Modal title="把设计带出去" subtitle="当前设计可导出为图片、独立项目或可继续编辑的项目包。" onClose={() => { if (!busy) setExporting(false); }}><div className="export-options"><button disabled={!!busy} onClick={() => runExport('png')}><FileImage size={25} /><div><strong>{busy === 'png' ? '正在捕获画面…' : '当前页面 PNG'}</strong><span>{page.name} · {width}px · 第 {clock.time.toFixed(2)} 秒</span></div><ArrowUpRight size={18} /></button>{(['pages', 'long', 'pdf'] as const).map(kind => <button key={kind} disabled={!!busy} onClick={() => runExport(kind)}><FileImage size={25} /><div><strong>{busy === kind ? '正在导出全部页面…' : kind === 'pages' ? '全部页面 PNG' : kind === 'long' ? '项目拼接长图' : '项目 PDF'}</strong><span>全部 {project!.pages.length} 个页面 · {width}px · {kind === 'pages' ? 'ZIP 打包' : kind === 'long' ? '按页面顺序拼接' : '每页保持画布尺寸'}</span></div><ArrowUpRight size={18} /></button>)}<button disabled={!!busy} onClick={() => runExport('react')}><Code2 size={25} /><div><strong>{busy === 'react' ? '正在生成代码…' : 'React 项目模板'}</strong><span>全部 {project!.pages.length} 个页面 · TypeScript · 资源与动画</span></div><ArrowUpRight size={18} /></button><button disabled={!!busy} onClick={() => runExport('design')}><FileArchive size={25} /><div><strong>{busy === 'design' ? '正在打包…' : '可编辑项目包'}</strong><span>.form.zip · 完整设计数据与内嵌图片</span></div><ArrowUpRight size={18} /></button></div></Modal>}
    {preview && <dialog open className="preview-dialog"><div className="preview-header"><span><Braces size={16} />{project!.name}<small>交互预览</small></span><button className="secondary-button" onClick={() => setPreview(false)}>返回设计</button></div><div className="preview-content"><CanvasFrame width={width} zoom={Math.min(1, (window.innerWidth - 140) / width, workshop ? zoom : 1)} time={clock.time} preview onReady={() => {}} /></div></dialog>}
  </div>;
}

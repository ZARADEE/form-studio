import { WorkshopPicker } from './WorkshopPicker';
import { ArrowUpRight, Component, Download, Expand, Plus, Search, Star, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStudio } from '../../app/store';
import { insertMaterial, loadReference, builtInMaterials, type LibraryMaterial, type MaterialSummary } from '../../core/registry/library';
import { categories, categoryOf, matches } from '../../core/registry/catalog';
import { createProject } from '../../core/registry/materials';
import { ProjectRenderer } from '../../core/renderer/ProjectRenderer';
import { downloadBlob, safeFilename } from '../../core/capture/capture';
import { IconButton, Modal, type Notify } from '../../components/ui';

const labels = { component: '组件', layout: '布局', preset: '样式' };
const filters = [['all','全部'], ...Object.entries(labels), ['starred','收藏'], ['mine','我的素材']];
const order = ['ownai-pitwall','form-weather','form-pendant','form-dashboard','form-prompt','finish-aurora','form-coast','form-lunar','form-goals','bento-board','plant','jelly','alpine-hero','darkroom','shark','pricing','pitwall-grid'];
const ranked = (id: string) => order.includes(id) ? order.indexOf(id) : order.length;
const builtins = builtInMaterials.slice().sort((a,b) => ranked(a.id) - ranked(b.id));
const isPersonal = (item: MaterialSummary): item is LibraryMaterial => 'updatedAt' in item;

function specimen(material: LibraryMaterial) {
  const project = createProject(material.name);
  const page = project.pages[0];
  const root = project.nodes[page.rootNodeId];
  const node = project.nodes[insertMaterial(project, material, root.id, 0, 0)];
  const width = Number(node.style.width) || 1080;
  const height = Number(node.style.height) || Number(node.style.minHeight) || Math.max(80, Number(node.style.fontSize || 20) * 2);
  root.style = { width, height, background: 'transparent' };
  project.tokens.background = 'transparent';
  project.breakpoints = [project.breakpoints[0]];
  return { project, page, width, height };
}

export function Sample({ item, live = false }: { item: MaterialSummary; live?: boolean }) {
  const [material, setMaterial] = useState<LibraryMaterial>();
  const [error, setError] = useState('');
  const host = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState([0,0]);
  const [over,setOver]=useState(false);
  useEffect(() => {
    let cancelled = false;
    const visible = new IntersectionObserver(([entry])=>{
      if (!entry.isIntersecting) return;
      visible.disconnect();
      const task = isPersonal(item) ? Promise.resolve(item) : loadReference(item.id);
      task.then(value => { if (!cancelled) setMaterial(value); }, () => { if (!cancelled) setError('无法载入素材'); });
    },{rootMargin:'320px'});
    const observer = new ResizeObserver(([entry]) => {
      setSize([entry.contentRect.width, entry.contentRect.height]);
    });
    visible.observe(host.current!);
    observer.observe(host.current!);
    return () => { cancelled = true; observer.disconnect(); visible.disconnect(); };
  }, [item]);
  const data = useMemo(() => {
    if (!material || material.kind === 'preset') return null;
    try { return specimen(material); } catch { return null; }
  }, [material]);
  const scale = data ? Math.min(size[0]/data.width, size[1]/data.height, item.kind==='component'?(live?1.7:1.2):Infinity) * (item.kind === 'component' ? .86 : 1) : 1;
  return <div className={'studio-sample' + (live ? ' live' : '')} ref={host}>
    {data ? <div style={{ position: 'absolute', width: data.width, height: data.height, transform: 'scale(' + scale + ')' }} inert={!live}>
      <ProjectRenderer project={data.project} pageId={data.page.id} width={data.width} time={0} staticPreview={!live} />
    </div> : material?.kind === 'preset' ? <div className="type-sample"
      onMouseEnter={()=>setOver(true)} onMouseLeave={()=>setOver(false)}
      style={{ ...material.style, ...(live && over ? material.hover : {}),transitionDuration:(material.hoverDuration??200)+'ms' }}>
      {['状态标签','悬停按钮'].includes(categoryOf(item)) ? <b>{categoryOf(item)==='状态标签' ? '●　'+item.name.split(' · ')[0] : '开始探索　↗'}</b> :
        <><strong>Aa</strong><span>形构  /  Studio</span></>}
    </div> : error || (material ? '素材结构无效' : '载入中…')}
  </div>;
}

export function MaterialLibrary({ notify }: { notify: Notify }) {
  const { library, createFromMaterial, removeMaterial, importMaterial } = useStudio();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState(useStudio.getState().returnToMaterials ? 'mine' : 'all');
  const [category,setCategory]=useState('');
  const header=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(header.current && header.current.getBoundingClientRect().bottom<0)header.current.scrollIntoView();
  },[category,kind,query]);
  const [starred,setStarred]=useState<string[]>(()=>{
    try {
      const saved=JSON.parse(localStorage.getItem('form.stars') || '[]');
      return Array.isArray(saved)?saved:[];
    } catch {return [];}
  });
  function favorite(id:string){
    const next=starred.includes(id)?starred.filter(k=>k!==id):[...starred,id];
    setStarred(next);
    try {localStorage.setItem('form.stars',JSON.stringify(next));}
    catch {notify('收藏仅在本次浏览生效');}
  }
  const [busy, setBusy] = useState('');
  const [preview, setPreview] = useState<MaterialSummary>();
  const [designing,setDesigning]=useState<MaterialSummary | 'new'>();
  const [deleting, setDeleting] = useState<MaterialSummary>();
  const [errors, setErrors] = useState<string[]>([]);
  const list = [...builtins, ...library];
  const byKind=(key:string)=>list.filter(m=>key==='all'||m.kind===key||(key==='mine' && isPersonal(m))||(key==='starred'&&starred.includes(m.id)));
  const scope=byKind(kind);
  const groups=categories(scope);
  const entries = scope.filter(m=>(!category || categoryOf(m)===category) && matches(m,query));
  async function useItem(m: MaterialSummary) {
    setBusy(m.id);
    try { await createFromMaterial(m.id); }
    catch (e) { notify(String(e)); }
    finally { setBusy(''); }
  }
  async function load(files: File[]) {
    const failed: string[] = [];
    setErrors([]);
    try {
      setBusy('import');
      const { readMaterial } = await import('../../core/registry/sourceImport');
      for (const file of files) {
        try { await importMaterial(await readMaterial(file)); }
        catch (e) { failed.push(file.name + ' · ' + String(e instanceof Error ? e.message : e).slice(0,180)); }
      }
      if (files.length > failed.length) {
        setKind('mine'); setQuery(''); setCategory(''); notify('已导入 ' + (files.length-failed.length) + ' 个素材');
      }
      setErrors(failed);
    } catch (e) { notify(String(e)); }
    finally { setBusy(''); }
  }
  return <>
    <div className="gallery-head" ref={header}>
      <div><h1>素材库</h1><p>从 {builtins.length} 个内置设计中挑选，或导入 HTML、ZIP 与形构素材 JSON。</p></div>
      <div className="gallery-commands">
      <button className="secondary-button" onClick={() => input.current?.click()} disabled={!!busy}><Upload size={16} />{busy === 'import' ? '正在导入…' : '导入素材'}</button>
        <button className="primary-button" onClick={()=>setDesigning('new')}><Plus size={16}/>新建组件</button>
      </div>
      <input ref={input} aria-label="选择素材文件" type="file" hidden multiple accept=".html,.htm,.zip,.json" onChange={e => {
        const files = Array.from(e.target.files ?? []); e.target.value = ''; if (files.length) void load(files);
      }}/>
    </div>
    {designing && <WorkshopPicker item={designing==='new'?undefined:designing} notify={notify} close={()=>setDesigning(undefined)}/>}
    {errors.length > 0 && <div role="alert" className="import-errors"><IconButton icon={X} label="关闭导入提示" onClick={() => setErrors([])} />{errors.map((msg,i) => <p key={i}>{msg}</p>)}</div>}
    <div className="collection-filters">
    <div className="gallery-tools"><div className="gallery-tabs">{filters.map(([key,label]) =>
      <button key={key} aria-pressed={kind === key} onClick={() => {setKind(key);setCategory('');}}>{label}<span>{byKind(key).length}</span></button>)}</div>
      <div className="search-field"><Search size={15} /><input aria-label="搜索素材库" placeholder="搜索名称、风格或来源" value={query} onChange={e => setQuery(e.target.value)} />{query && <IconButton icon={X} label="清空搜索" onClick={()=>setQuery('')} />}</div>
    </div>
    <div className="collection-tools">
      {(groups.length>1 || category) && <select aria-label="细分分类" value={category} onChange={e=>setCategory(e.target.value)}>
        <option value="">全部分类</option>{groups.map(([name,count])=><option key={name} value={name}>{name} · {count}</option>)}
      </select>}
      {groups.slice(0,6).map(([group])=>groups.length>1 && <button key={group} aria-pressed={category===group} onClick={()=>setCategory(category===group?'':group)}>{group}</button>)}
      <span>{entries.length} 项</span>
      {(category || query) && <button onClick={()=>{setQuery('');setCategory('');}}>清除筛选</button>}
    </div>
    </div>
    <div className="material-library-grid">{entries.map(m => <article className="material-showcase" key={m.id}>
      <div className="gallery-image"><Sample item={m}/><button aria-label={'预览 ' + m.name} onClick={()=>setPreview(m)}><span><Expand size={15}/>预览</span></button></div>
      <button className="favorite-material" aria-label={'收藏 '+m.name} aria-pressed={starred.includes(m.id)} onClick={()=>favorite(m.id)}><Star size={15} fill={starred.includes(m.id)?'currentColor':'none'}/></button>
      <div className="gallery-info">
        <div className="gallery-meta"><span>{labels[m.kind]} · {categoryOf(m)}</span>{!isPersonal(m) && (m.source ? <a href={m.source} target="_blank" rel="noreferrer">OwnAI <ArrowUpRight size={12}/></a> : 'FORM')}</div>
        <h3>{m.name}</h3><p title={m.description}>{m.description}</p>
        <div className="gallery-actions"><button className="edit-material" aria-label={'编辑素材 '+m.name} onClick={()=>setDesigning(m)}><Component size={15}/>编辑素材</button>
          <button className="from-material" aria-label="使用素材新建项目" title="使用素材新建项目" disabled={!!busy} onClick={()=>void useItem(m)}>{busy===m.id?'准备中…':'新建项目'}<ArrowUpRight size={14}/></button>
          {isPersonal(m) && <><IconButton icon={Download} label={'导出素材 ' + m.name} onClick={()=>void downloadBlob(new Blob([JSON.stringify(m)],{type:'application/json'}),safeFilename(m.name) + '.material.json').catch(e=>notify(String(e)))}/>
            <IconButton icon={Trash2} label={'删除素材 ' + m.name} onClick={()=>setDeleting(m)}/></>}
        </div>
      </div></article>)}</div>
    {!entries.length && <div className="empty-state">没有匹配的素材。可以更换分类、导入文件或在编辑器中保存组件。</div>}
    {preview && <Modal title={preview.name} subtitle={preview.description} onClose={()=>setPreview(undefined)}>
      <Sample item={preview} live/>
      <div className="gallery-footer"><span>{preview.kind==='preset'?'将指针移到色卡上试用悬停样式':'预览不会创建项目'}</span><button className="secondary-button" onClick={()=>{setDesigning(preview);setPreview(undefined);}}>编辑素材</button><button disabled={!!busy} className="primary-button" onClick={()=>void useItem(preview)}>使用素材新建项目<ArrowUpRight size={16}/></button></div>
    </Modal>}
    {deleting && <Modal title={'删除 ' + deleting.name + '？'} subtitle="已经使用此素材的项目会保留原样。" onClose={()=>setDeleting(undefined)}>
      <div className="gallery-footer"><button className="secondary-button" onClick={()=>setDeleting(undefined)}>取消</button><button className="primary-button" onClick={()=>void removeMaterial(deleting.id).then(()=>setDeleting(undefined),e=>notify(String(e)))}>确认删除</button></div>
    </Modal>}
  </>;
}

import { WorkshopPicker } from './WorkshopPicker';
import { ArrowDownToLine, ArrowUpRight, Box, Component, Copy, FolderOpen, Grid2X2, Layers, LoaderCircle, MoreHorizontal, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { useRef, useState, useEffect } from 'react';
import { useStudio } from '../../app/store';
import { Brand, IconButton, Modal, type Notify } from '../../components/ui';
import { ProjectRenderer } from '../../core/renderer/ProjectRenderer';
import { referenceMaterials } from '../../core/registry/library';
import { MaterialLibrary } from './MaterialLibrary';
import { downloadBlob, safeFilename } from '../../core/capture/capture';
import { exportDesignProject, readDesignProject } from '../../core/generators/exportProject';
import type { ProjectDocument } from '../../core/schema/project';

function Thumbnail({ project }: { project: ProjectDocument }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);
  useEffect(() => {
    let frame = 0;
    const observer = new ResizeObserver(([entry]) => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => setScale(entry.contentRect.width / 1080)); });
    if (ref.current) observer.observe(ref.current); return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, []);
  return <div className="project-thumbnail" ref={ref} aria-hidden="true" inert>
    <div className="thumbnail-content" style={{ transform: `scale(${scale})` }}>
      <ProjectRenderer project={project} pageId={project.pages[0].id} width={1080} time={2} staticPreview />
    </div>
  </div>;
}

export function ProjectLibrary({ notify }: { notify: Notify }) {
  const { projects, ready, error, open, createProject, removeProject, importProject, duplicateProject, library } = useStudio();
  const materials = [...referenceMaterials, ...library];
  const [designing,setDesigning] = useState(false);
  const [view, setView] = useState<'projects' | 'materials'>(()=>useStudio.getState().returnToMaterials?'materials':'projects');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('updated');
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [withExample, setWithExample] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<ProjectDocument | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const filtered = projects.filter(p => p.name.toLowerCase().includes(search.toLowerCase())).sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name, 'zh-CN') : sort === 'created' ? b.createdAt.localeCompare(a.createdAt) : b.updatedAt.localeCompare(a.updatedAt));
  const startCreate = () => { setName(''); setCreating(true); };
  return <div className="library-layout">
    <aside className="library-sidebar">
      <Brand />
      <div className="workspace-label">PERSONAL WORKSPACE <span>01</span></div>
      <nav>
        <button className={view === 'projects' ? 'nav-item selected' : 'nav-item'} onClick={() => setView('projects')}><Grid2X2 size={17} />项目库<span>{projects.length.toString().padStart(2, '0')}</span></button>
        <button className={view === 'materials' ? 'nav-item selected' : 'nav-item'} onClick={() => setView('materials')}><Box size={17} />素材库<span>{materials.length.toString().padStart(2, '0')}</span></button>
        <button className="nav-item workshop-link" onClick={()=>setDesigning(true)}><Component size={17}/>组件工坊<Plus size={14}/></button>
      </nav>
      {designing && <WorkshopPicker close={()=>setDesigning(false)} notify={notify}/>} 
      <div className="sidebar-note"><span className="note-cross">+</span><p>让想法有形。<br />让设计发生。</p><small>A SPACE FOR YOUR IDEAS.</small></div>
      <div className="local-indicator"><span /><div>本地工作空间<small>{window.formDesktop ? '数据保存在本机客户端' : '数据保存在当前浏览器'}</small></div><span className="version">v0.4</span></div>
    </aside>
    <main className="library-main">
      <header className="library-topbar"><span>工作空间 <span className="muted">/</span> {view === 'projects' ? '项目库' : '素材库'}</span><div className="topbar-right"><span className="status-dot" />LOCAL FIRST<span className="user-avatar">我</span></div></header>
      <section className={view === 'materials' ? 'library-content gallery' : 'library-content'}>
        <div className="section-eyebrow"><span>YOUR CREATIVE SPACE</span><span>DESIGN → BUILD → EXPORT</span></div>
        <div className="library-heading"><div><h1>{view === 'projects' ? <>把想法，<br /><span>放到画布上。</span></> : <>好设计，<br /><span>从一个组件开始。</span></>}</h1><p>{view === 'projects' ? '从第一块积木开始，搭建属于你的界面。' : '选择组件，在画布中调整、组合与创造。'}</p></div><button className="primary-button" onClick={startCreate}><Plus size={17} />新建项目<ArrowUpRight size={17} /></button></div>
        <div className="library-toolbar"><div className="section-title"><span>{view === 'projects' ? '全部项目' : '基础素材'}</span><span className="count-badge">{view === 'projects' ? projects.length : materials.length}</span></div><div className="library-actions">
          {view === 'projects' && <><div className="search-field"><Search size={15} /><input aria-label="搜索项目" placeholder="搜索项目…" value={search} onChange={e => setSearch(e.target.value)} />{search && <button aria-label="清除搜索" onClick={() => setSearch('')}><X size={13} /></button>}</div><button className="secondary-button" onClick={() => fileInput.current?.click()} disabled={busy}><Upload size={14} />导入项目</button></>}
        </div></div>
        {view === 'projects' && <label className="project-sort">排序 <select aria-label="项目排序" value={sort} onChange={e => setSort(e.target.value)}><option value="updated">最近更新</option><option value="created">最近创建</option><option value="name">按名称</option></select></label>}
        <input ref={fileInput} type="file" hidden accept=".zip,.json" onChange={async e => {
          const file = e.target.files?.[0]; if (!file) return;
          setBusy(true);
          try { await importProject(await readDesignProject(file)); notify('项目已导入'); } catch (error) { notify(`导入失败：${String(error)}`); } finally { setBusy(false); e.target.value = ''; }
        }} />
        {error && <div className="error-panel">{error}</div>}
        {!ready ? <div className="empty-state"><LoaderCircle className="spin" size={24} />正在打开工作空间…</div> : view === 'projects' ? <>
          <div className="projects-grid">
            {filtered.map((project, index) => <article className="project-card" key={project.id} onDoubleClick={() => open(project.id)}>
              <div className="project-cover"><Thumbnail project={project} /><span className="project-index">{String(index + 1).padStart(2, '0')} / PROJECT</span><button className="open-project" onClick={() => open(project.id)} aria-label={`打开 ${project.name}`}><ArrowUpRight size={23} /></button></div>
              <div className="project-info"><div><h3>{project.name}</h3><p><Layers size={12} />{project.pages.length} 个页面<span>·</span>{new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit' }).format(new Date(project.updatedAt))} 更新</p></div><details className="project-menu"><summary aria-label={`项目操作 ${project.name}`}><MoreHorizontal size={19} /></summary><div>
                <button onClick={() => open(project.id)}><FolderOpen size={14} />打开设计</button>
                <button onClick={() => { void duplicateProject(project.id).then(() => notify('项目已复制'), e => notify(String(e))); }}><Copy size={14} />复制项目</button>
                <button onClick={async () => { try { downloadBlob(await exportDesignProject(project), `${safeFilename(project.name)}.form.zip`); } catch (e) { notify(String(e)); } }}><ArrowDownToLine size={14} />导出项目包</button>
                <button className="danger-text" onClick={() => setDeleting(project)}><Trash2 size={14} />删除项目</button>
              </div></details></div>
            </article>)}
            {!search && <button className="new-project-card" onClick={startCreate}><span className="new-project-icon"><Plus size={27} strokeWidth={1} /></span><strong>下一件作品，从这里开始</strong><small>空白画布，无限可能</small><span className="card-create-link">创建项目 <ArrowUpRight size={14} /></span></button>}
          </div>
          {!filtered.length && search && <div className="empty-state">没有找到“{search}”相关的项目<button className="secondary-button" onClick={() => setSearch('')}>查看全部项目</button></div>}
        </> : <MaterialLibrary notify={notify} />}
        <footer className="library-footer"><span>FORM FOLLOWS YOUR IDEAS.</span><span>{view === 'projects' ? '双击项目卡片，继续设计' : '进入项目后，可将素材拖入画布'} <ArrowUpRight size={12} /></span></footer>
      </section>
    </main>
    {creating && <Modal title="开始一个新项目" subtitle="给想法起个名字，然后进入画布。" onClose={() => setCreating(false)}><form onSubmit={async e => {
      e.preventDefault(); setBusy(true);
      try { await createProject(name, withExample); setCreating(false); } catch (error) { notify(String(error)); } finally { setBusy(false); }
    }}><label className="form-label">项目名称<input autoFocus maxLength={100} placeholder="例如：我的设计工作室" value={name} onChange={e => setName(e.target.value)} /></label><div className="template-options"><button type="button" className={!withExample ? 'template-option active' : 'template-option'} onClick={() => setWithExample(false)}><span>＋</span><strong>空白画布</strong><small>从零开始设计</small></button><button type="button" className={withExample ? 'template-option active' : 'template-option'} onClick={() => setWithExample(true)}><span>▦</span><strong>Bento 示例</strong><small>从已有结构开始</small></button></div><button className="primary-button modal-submit" disabled={busy}>{busy ? '正在创建…' : '创建并开始设计'}<ArrowUpRight size={17} /></button></form></Modal>}
    {deleting && <Modal title="删除这个项目？" subtitle={`“${deleting.name}”的本地设计将被删除。可先导出项目包留存。`} onClose={() => setDeleting(null)}><div className="modal-actions"><button className="secondary-button" onClick={() => setDeleting(null)}>取消</button><button className="danger-button" onClick={async () => { try { await removeProject(deleting.id); setDeleting(null); } catch (error) { notify(String(error)); } }}>删除项目</button></div></Modal>}
  </div>;
}

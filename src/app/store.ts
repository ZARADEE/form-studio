import { create } from 'zustand';
import { createNode, createProject } from '../core/registry/materials';
import { newId, parentOf, parseProject, type ComponentType, type DesignNode, type ProjectDocument } from '../core/schema/project';
import {groupLayers,ungroupLayers,type Bounds} from '../core/commands/group';
import { moveNode, removeSubtree } from '../core/commands/document';
import * as db from '../core/persistence/database';
import { collectMaterial, insertMaterial, loadReference, materialSchema, type LibraryMaterial } from '../core/registry/library';

import { fitWorkshop, ensureComponentContainer, isProtected, publishDraft, workshopDocument, type Starter, type Workshop } from '../core/registry/workshop';

function insertTarget(p: ProjectDocument, id: string, workshop: Workshop | null) {
  if (!workshop || id !== p.pages[0].rootNodeId) return id;
  return ensureComponentContainer(p).id;
}

export type WebSelection = {nodeId:string; key?:string; tag?:string; text?:string; styles?:Record<string,string>; width?:number; height?:number; copy?:string};
type State = {
  extraIds:string[]; toggleLayer:(id:string)=>void;
  combine:(doc:Document|null)=>void; separate:()=>void;
  gesture: 'start'|'active'|null; startGesture:()=>void; endGesture:()=>void;
  inside: WebSelection|null; setInside: (target:WebSelection|null)=>void;
  hoverId: string|null; showHover: (id:string|null)=>void;
  workshop: Workshop | null; hasDraft: boolean; returnToMaterials: boolean;
  beginDesign: (kind: Starter | 'resume', materialId?: string) => Promise<void>;
  finishDesign: (action: 'publish' | 'copy' | 'discard' | 'keep', poster?:string) => Promise<void>;
  projects: ProjectDocument[]; project: ProjectDocument | null; ready: boolean; error: string;
  library: LibraryMaterial[];
  saveMaterial: (kind: 'component' | 'layout' | 'preset') => Promise<void>;
  removeMaterial: (id: string) => Promise<void>;
  importMaterial: (input: unknown) => Promise<void>;
  addMaterial: (id: string, parentId?: string, x?: number, y?: number) => Promise<void>;
  createFromMaterial: (id: string) => Promise<void>;
  duplicateProject: (id: string) => Promise<void>;
  selectedId: string | null; pageId: string; breakpoint: string; zoom: number;
  past: ProjectDocument[]; future: ProjectDocument[]; savedRevision: number; saveError: string;
  initialize: () => Promise<void>;
  createProject: (name: string, example?: boolean) => Promise<void>;
  open: (id: string) => void; close: () => void; select: (id: string | null) => void;
  commit: (edit: (draft: ProjectDocument) => void) => void;
  updateNode: (id: string, update: Partial<DesignNode>) => void;
  addNode: (type: ComponentType, parentId?: string, x?: number, y?: number) => void;
  removeNode: (id: string) => void; duplicateNode: (id: string) => void;
  moveNode: (id: string, parentId: string, index?: number) => void;
  addPage: () => void; setPage: (id: string) => void;
  undo: () => void; redo: () => void;
  removeProject: (id: string) => Promise<void>;
  importProject: (input: unknown) => Promise<void>;
  saved: (id: string, revision: number, error?: string) => void;
};

function revised(project: ProjectDocument, revision: number) {
  return { ...project, revision, updatedAt: new Date().toISOString() };
}

export const useStudio = create<State>((set, get) => ({
  gesture:null,startGesture:()=>set({gesture:'start'}),endGesture:()=>set({gesture:null}),
  extraIds:[],
  toggleLayer:id=>{
    const {selectedId,extraIds,project,breakpoint}=get();
    if(!project || !selectedId || breakpoint!=='desktop')return get().select(id);
    const parent=parentOf(project,selectedId);
    if(parent?.container!=='free' || !parent.children.includes(id) || [id,selectedId].some(key=>project.nodes[key]?.locked || project.nodes[key]?.hidden)) return get().select(id);
    if(id===selectedId) {set({extraIds:[]});return;}
    set({extraIds:extraIds.includes(id)?extraIds.filter(n=>n!==id):[...extraIds,id], hoverId:null,inside:null});
  },
  combine:doc=>{
    const {selectedId,extraIds,project}=get();
    if(!doc || !selectedId || !extraIds.length || !project) return;
    const bounds:Record<string,Bounds>={};
    for(const id of [selectedId,...extraIds]) {
      const el=doc.querySelector<HTMLElement>('[data-node-id="'+id+'"]');
      if(!el || !el.offsetWidth || project.nodes[id].locked) return;
      bounds[id]={x:el.offsetLeft,y:el.offsetTop,width:el.offsetWidth,height:el.offsetHeight};
    }
    let group='';
    get().commit(p=>{ group=groupLayers(p,bounds); });get().select(group);
  },
  separate:()=>{
    const {selectedId,workshop,project}=get();
    if(!selectedId || !project || isProtected(project,selectedId,workshop)) return;
    let first:string|undefined;
    get().commit(p=>{first=ungroupLayers(p,selectedId);}); get().select(first??null);
  },
  inside:null, hoverId:null, setInside:inside=>set({inside,hoverId:null}), showHover:hoverId=>set({hoverId}),
  workshop:null, hasDraft:false, returnToMaterials:false,
  projects: [], project: null, ready: false, error: '', library: [], selectedId: null, pageId: '', breakpoint: 'desktop', zoom: 0.65,
  past: [], future: [], savedRevision: -1, saveError: '',
  initialize: async () => {
    try {
      let projects = await db.listProjects();
      if (!projects.length && !await db.hasInitialized()) { const example = createProject('留白 / Design in balance', true); await db.saveProject(example); projects = [example]; }
      await db.markInitialized();
      set({ projects, hasDraft:!!(await db.readDraft()), library: await db.listMaterials(), ready: true });
    } catch (error) { set({ ready: true, error: `本地数据库无法打开：${String(error)}` }); }
  },
  beginDesign: async (kind,materialId) => {
    if (get().project) return;
    const draft = kind === 'resume' ? await db.readDraft() : workshopDocument(kind, materialId
      ? get().library.find(m=>m.id === materialId) ?? await loadReference(materialId) : undefined);
    if (!draft) throw new Error('找不到之前的草稿');
    const { project, workshop } = draft;
    if (kind !== 'resume') await db.writeDraft(draft);
    const page = project.pages[0];
    const fit = Math.min(1,(window.innerWidth-602)/project.breakpoints[0].width,(window.innerHeight-254)/Number(project.nodes[page.rootNodeId].style.height));
    set({ project, workshop, hasDraft:true, zoom:Math.max(.25,Math.floor(fit*100)/100),
      selectedId:project.nodes[page.rootNodeId].children[0], pageId:page.id, past:[], future:[], savedRevision:project.revision, saveError:'', breakpoint:'desktop' });
  },
  finishDesign: async (action,poster) => {
    const {project,workshop} = get(); if (!workshop || !project) return;
    const item = action === 'publish' || action === 'copy' ? publishDraft({project,workshop},action==='copy') : null;
    if (item?.rootId && item.nodes && poster) item.nodes[item.rootId].props.poster=poster;
    clearTimeout(saveTimers.get(project.id)); saveTimers.delete(project.id);
    if (item) await db.publishMaterial(item);
    else if (action === 'keep') await db.writeDraft({project,workshop});
    else await db.clearDraft();
    set({ project:null, workshop:null, hasDraft: action === 'keep', returnToMaterials:true,
      selectedId:null, past:[], future:[], zoom:.65,
      library:item ? [item,...get().library.filter(m=>m.id!==item.id)] : get().library });
  },
  createProject: async (name, example = false) => {
    const project = createProject(name.trim() || '未命名项目', example);
    await db.saveProject(project);
    set({ projects: [project, ...get().projects] }); get().open(project.id);
  },
  saveMaterial: async kind => {
    const { project, selectedId } = get(); if (!project || !selectedId) throw new Error('请先选择组件');
    const material = collectMaterial(project, selectedId, kind); await db.saveMaterial(material);
    set({ library: [material, ...get().library] });
  },
  removeMaterial: async id => { await db.deleteMaterial(id); set({ library: get().library.filter(m => m.id !== id) }); },
  importMaterial: async input => {
    const material = materialSchema.parse(input); material.id = newId(); material.builtin = false; material.updatedAt = new Date().toISOString();
    const probe = createProject('素材验证'); insertMaterial(probe, material, probe.pages[0].rootNodeId); parseProject(probe);
    await db.saveMaterial(material); set({ library: [material, ...get().library] });
  },
  addMaterial: async (id, parentId, x, y) => {
    const origin=get().project?.id;
    const material = get().library.find(m => m.id === id) ?? await loadReference(id);
    const { project, selectedId, pageId } = get(); if (!project || origin!==project.id) return;
    const selected = project.nodes[selectedId ?? ''];
    const targetId = material.kind === 'preset' ? selectedId ?? project.pages.find(p => p.id === pageId)!.rootNodeId
      : parentId ?? (selected?.component.type === 'container' ? selected.id : project.pages.find(p => p.id === pageId)!.rootNodeId);
    if (get().workshop?.kind === 'preset' && material.kind !== 'preset') return;
    let inserted = '';
    get().commit(p => {
      const target = material.kind === 'preset' ? targetId : insertTarget(p,targetId,get().workshop);
      inserted = insertMaterial(p,material,target,x ?? (material.kind === 'layout' ? 0 : 24),y ?? (material.kind === 'layout' ? 0 : 24));
      const n = p.nodes[inserted];
      if (material.kind !== 'preset' && p.nodes[target].container==='free') {
        const siblings=p.nodes[target].children.filter(k=>k!==inserted).map(k=>p.nodes[k]);
        if (parentId && target!==parentId) {
          n.placement.x=Math.max(0,n.placement.x-p.nodes[target].placement.x);
          n.placement.y=Math.max(0,n.placement.y-p.nodes[target].placement.y);
        }
        if (!parentId && material.kind==='component') {
          while(siblings.some(s=>s.placement.x===n.placement.x && s.placement.y===n.placement.y)) {
            n.placement.x+=18;n.placement.y+=18;
          }
        }
      }
      if (material.kind === 'layout' && p.pages.some(page => page.rootNodeId === target)) {
        const pageRoot = p.nodes[target], added = p.nodes[inserted];
        pageRoot.style.height = Math.max(Number(pageRoot.style.height) || 0, (Number(added.style.height) || 0) + added.placement.y);
        for (const [bp,override] of Object.entries(added.responsive)) {
          if (!Number(override.height)) continue;
          if (Number(added.style.width)>=1080 && !override.width) {
            override.width='100%';
            override.left=0;
          }
          const pageStyle=pageRoot.responsive[bp]??={};
          pageStyle.height=Math.max(Number(pageStyle.height ?? pageRoot.style.height),Number(override.height)+added.placement.y);
        }
      }
    });
    set({selectedId:inserted});
  },
  createFromMaterial: async id => {
    const material = get().library.find(m => m.id === id) ?? await loadReference(id);
    const project = createProject(material.name); const root = project.nodes[project.pages[0].rootNodeId];
    let target = root;
    if (material.kind === 'preset') {
      target = createNode('button', 380, 320);
      target.name = '样式示例';
      target.props.text = '形构  /  Form Studio  ↗';
      Object.assign(target.style, { width: 320, height: 90, fontSize: 20 });
      target.responsive.mobile = { left: 35, top: 175 };
      target.responsive.tablet = { left: 224 };
      root.children.push(target.id);
      project.nodes[target.id] = target;
    }
    const inserted = insertMaterial(project, material, target.id, 0, 0);
    if (material.kind === 'layout' && (Number(project.nodes[inserted].style.width) || 1080) >= 1080) {
      const node = project.nodes[inserted];
      root.style.height = Number(node.style.height) || 820;
      node.style.width = '100%';
      for (const [bp, style] of Object.entries(node.responsive)) {
        if (style.height) root.responsive[bp] = { height: style.height };
      }
    } else if (material.kind !== 'preset') {
      const node = project.nodes[inserted];
      const width = Number(node.style.width) || 1080;
      root.style.height = Math.max(760, (Number(node.style.height) || 0) + 100);
      node.placement = { x: Math.max(0, Math.round((1080-width)/2)), y: 48 };
      for (const bp of project.breakpoints.slice(1)) {
        const size = node.responsive[bp.id];
        node.responsive[bp.id] = { left: Math.max(0,(bp.width-(Number(size?.width)||width))/2), maxWidth:'100%', ...size };
        if (Number(size?.height)) root.responsive[bp.id]={height:Math.max(760,Number(size.height)+100)};
      }
    }
    await db.saveProject(project); set({ projects: [project, ...get().projects] }); get().open(project.id);
  },
  duplicateProject: async id => {
    const original = get().projects.find(p => p.id === id); if (!original) return;
    const project = structuredClone(original); project.id = newId(); project.name += ' 副本'; project.revision = 0;
    project.createdAt = project.updatedAt = new Date().toISOString(); await db.saveProject(project); set({ projects: [project, ...get().projects] });
  },
  open: id => {
    const project = get().projects.find(p => p.id === id);
    if (project) set({ workshop:null, returnToMaterials:false, project: structuredClone(project), pageId: project.pages[0].id, selectedId: null, past: [], future: [], savedRevision: project.revision, saveError: '', breakpoint: 'desktop' });
  },
  close: () => set({ project: null, selectedId: null, past: [], future: [] }),
  select: selectedId => set({ selectedId, extraIds:[], inside:null,hoverId:null }),
  commit: edit => {
    const current = get().project; if (!current) return;
    const draft = structuredClone(current); edit(draft);
    if (get().workshop) fitWorkshop(draft);
    const next = revised(draft, current.revision + 1);
    set({ project: next, projects: get().projects.map(p => p.id === next.id ? next : p), gesture:get().gesture?'active':null, past: get().gesture==='active'?get().past:[...get().past.slice(-59), current], future: [], saveError: '' });
  },
  updateNode: (id, update) => get().commit(p => { if (p.nodes[id]) Object.assign(p.nodes[id], update); }),
  addNode: (type, parentId, x = 32, y = 32) => {
    const current = get().project; if (!current) return;
    const page = current.pages.find(p => p.id === get().pageId)!;
    const selected = current.nodes[get().selectedId ?? ''];
    const target = parentId ?? (selected?.component.type === 'container' ? selected.id : page.rootNodeId);
    if (current.nodes[target]?.component.type !== 'container') return;
    if (get().workshop?.kind === 'preset') return;
    const node = createNode(type, x, y);
    if (type==='container') {
      node.container='free';node.style={width:300,height:210,background:'#dedfd8',borderRadius:12};
    }
    get().commit(p => {
      const actual = insertTarget(p,target,get().workshop);
      const container = p.nodes[actual];
      if (container.container === 'free') {
        const siblings = container.children.map(key=>p.nodes[key]);
        if (actual !== target && parentId) {
          node.placement.x = Math.max(0,x-container.placement.x); node.placement.y = Math.max(0,y-container.placement.y);
        }
        while (siblings.some(n=>n.placement.x===node.placement.x && n.placement.y===node.placement.y)) {
          node.placement.x += 18; node.placement.y += 18;
        }
      }
      p.nodes[node.id] = node; container.children.push(node.id);
    });
    set({ selectedId: node.id });
  },
  removeNode: id => {
    const {project,workshop}=get();
    if(!project || project.nodes[id]?.locked || isProtected(project,id,workshop)) return;
    get().commit(p => removeSubtree(p,id)); set({selectedId:null});
  },
  duplicateNode: id => {
    const project = get().project; if (!project || isProtected(project,id,get().workshop)) return;
    let duplicateId = '';
    get().commit(p => {
      const clone = (nodeId: string): string => {
        const copy = structuredClone(p.nodes[nodeId]); copy.id = newId();
        copy.children = copy.children.map(clone); p.nodes[copy.id] = copy; return copy.id;
      };
      duplicateId = clone(id); p.nodes[duplicateId].name += ' 副本';
      p.nodes[duplicateId].placement.x += 20; p.nodes[duplicateId].placement.y += 20;
      const parent = parentOf(p, id)!; parent.children.splice(parent.children.indexOf(id) + 1, 0, duplicateId);
    }); set({ selectedId: duplicateId });
  },
  moveNode: (id,parentId,index) => {
    const {project,workshop} = get();
    if(!project || project.nodes[id]?.locked || isProtected(project,id,workshop) || (workshop && parentId===project.pages[0].rootNodeId)) return;
    get().commit(p=>{ moveNode(p,id,parentId,index); });
  },
  addPage: () => {
    const root = createNode('container', 0, 0); root.container = 'free'; root.name = '页面画布';
    root.style = { width: '100%', height: 820, background: '#edeee7' };
    const pageId = newId();
    get().commit(p => {
      p.nodes[root.id] = root;
      let number = p.pages.length + 1;
      while (p.pages.some(page => page.route === `/page-${number}`)) number++;
      p.pages.push({ id: pageId, name: `页面 ${number}`, route: `/page-${number}`, rootNodeId: root.id });
    }); set({ pageId, selectedId: null });
  },
  setPage: pageId => set({ pageId, selectedId: null }),
  undo: () => {
    const { past, project, future } = get(); if (!past.length || !project) return;
    const next = revised(past[past.length - 1], project.revision + 1);
    set({ project: next, projects: get().projects.map(p => p.id === next.id ? next : p), past: past.slice(0, -1), future: [project, ...future], selectedId:next.nodes[get().selectedId ?? ""]?get().selectedId:null, inside:null,hoverId:null, pageId: next.pages.some(p => p.id === get().pageId) ? get().pageId : next.pages[0].id });
  },
  redo: () => {
    const { past, project, future } = get(); if (!future.length || !project) return;
    const next = revised(future[0], project.revision + 1);
    set({ project: next, projects: get().projects.map(p => p.id === next.id ? next : p), past: [...past, project], future: future.slice(1), selectedId:next.nodes[get().selectedId ?? ""]?get().selectedId:null, inside:null,hoverId:null });
  },
  removeProject: async id => { clearTimeout(saveTimers.get(id)); saveTimers.delete(id); await db.deleteProject(id); set({ projects: get().projects.filter(p => p.id !== id) }); },
  importProject: async input => {
    const project = parseProject(input); project.id = newId(); project.name = project.name.slice(0,190)+' · 导入'; project.revision = 0; project.updatedAt = new Date().toISOString();
    await db.saveProject(project); set({ projects: [project, ...get().projects] }); get().open(project.id);
  },
  saved: (id, revision, error = '') => {
    if (get().project?.id === id) set(s => ({ savedRevision: Math.max(s.savedRevision, error ? -1 : revision), saveError: error }));
  },
}));

// Capture the document at each revision; database transactions reject stale writes.
const saveTimers = new Map<string, ReturnType<typeof setTimeout>>();
useStudio.subscribe((state, previous) => {
  if (state.extraIds.length && (state.selectedId!==previous.selectedId || state.breakpoint!==previous.breakpoint || state.project!==previous.project)) useStudio.setState({extraIds:[]});
  if ((state.selectedId !== previous.selectedId || state.breakpoint!==previous.breakpoint) && (state.inside || state.hoverId)) {
    useStudio.setState({inside:null,hoverId:null});
  }
  if (state.project === previous.project || !state.project) return;
  const snapshot = state.project;
  clearTimeout(saveTimers.get(snapshot.id));
  saveTimers.set(snapshot.id, setTimeout(() => {
    saveTimers.delete(snapshot.id);
    (state.workshop ? db.writeDraft({project:snapshot,workshop:state.workshop}) : db.saveProject(snapshot)).then(() => state.saved(snapshot.id, snapshot.revision), error => state.saved(snapshot.id, snapshot.revision, String(error)));
  }, 300));
});

export async function flushSave() {
  const state = useStudio.getState();
  if (!state.project) return;
  clearTimeout(saveTimers.get(state.project.id)); saveTimers.delete(state.project.id);
  const snapshot = state.project;
  try { if (state.workshop) await db.writeDraft({project:snapshot,workshop:state.workshop}); else await db.saveProject(snapshot); state.saved(snapshot.id, snapshot.revision); }
  catch (error) { state.saved(snapshot.id, snapshot.revision, String(error)); throw error; }
}

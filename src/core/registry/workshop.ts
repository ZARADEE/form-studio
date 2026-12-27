import { createNode, createProject } from './materials';
import { collectMaterial, insertMaterial, materialSchema, type LibraryMaterial } from './library';
import { newId, parentOf, parseProject, type DesignNode, type ProjectDocument } from '../schema/project';

export type Workshop = { kind: LibraryMaterial['kind']; originalId?: string; source?: string };
export type Draft = { project: ProjectDocument; workshop: Workshop };
export const starters = [
  ['card','图文卡片','自由叠放图片、标题与按钮'],
  ['button','按钮','修改文字、圆角和悬停效果'],
  ['empty','空白组件','在自由容器中添加图层'],
  ['row','横向布局','用 Flex 组织一组内容'],
  ['preset','样式预设','制作可复用的颜色和边框'],
  ['text','文字','调整字号、字重与行距'],
] as const;
export type Starter = typeof starters[number][0];

function starter(kind: Starter) {
  const wrap = ['card','empty','row'].includes(kind);
  const n = createNode(wrap ? 'container' : kind === 'text' ? 'text' : 'button');
  n.name = starters.find(s => s[0] === kind)![1];
  const nodes = { [n.id]: n };
  function layer(type: 'text'|'image'|'button', name: string, text: string, x: number, y: number, style: DesignNode['style']) {
    const child = createNode(type,x,y);
    nodes[child.id] = child; n.children.push(child.id);
    child.name = name;
    if (type !== 'image') child.props.text = text;
    Object.assign(child.style,style);
    return child;
  }
  n.style = { width: 428, height: 340, borderRadius: 22, background: '#ffffff' };
  if (kind === 'card') {
    n.container = 'free';
    Object.assign(n.style,{ height: 398, background:'#faf9f5', boxShadow:'0 14px 34px rgba(20,26,35,.14)' });
    layer('image','建筑封面','',18,18,{width:392,height:210,borderRadius:14,overflow:'hidden'});
    layer('text','分类','ARCHITECTURE   /   01',22,250,{fontSize:11,letterSpacing:2,color:'#717665',width:280});
    layer('text','标题','林间美术馆',22,276,{fontSize:30,fontWeight:650,letterSpacing:-1,width:376});
    layer('text','副标题','现代建筑系列   ·   京都',22,343,{fontSize:14,color:'#696b61',width:235});
    layer('button','详情按钮','查看详情  ↗',276,330,{width:132,height:46,borderRadius:24,background:'#27332c',color:'#ffffff'});
  } else if (kind === 'empty') n.container = 'free';
  else if (kind === 'row') {
    Object.assign(n.style,{width:540,height:116,padding:24,flexDirection:'row',gap:16,alignItems:'center'});
    layer('image','缩略图','',0,0,{width:68,height:68,borderRadius:12,overflow:'hidden'});
    layer('text','标题','项目概览',0,0,{fontWeight:600,fontSize:21,flex:1});
    layer('button','查看','打开  ↗',0,0,{width:116,height:44,borderRadius:10});
  } else if (kind === 'text') {
    n.props.text = '从这里开始。';
    n.style = { width:400, fontWeight:600, fontSize:50, lineHeight:1.3, color:'#23312b', letterSpacing:-2 };
  } else {
    n.style = {width:232,height:68,fontSize:18,fontWeight:550,borderRadius:16,background:'#23312b',color:'#ffffff'};
    n.props.text = '探索更多   ↗';
    n.hover = { background:'#c9e7a3',color:'#23312b' };
  }
  return { n,nodes };
}

export function workshopDocument(kind: Starter, material?: LibraryMaterial): Draft {
  const sample = starter(material?.kind === 'preset' ? 'preset' : kind);
  const name = material?.name ?? sample.n.name;
  const project = createProject(name);
  const stage = project.nodes[project.pages[0].rootNodeId];
  stage.name = '工作区';
  const workshop: Workshop = {
    kind: material?.kind ?? (kind === 'preset' ? 'preset' : kind === 'row' ? 'layout' : 'component'),
    originalId: material && !material.builtin ? material.id : undefined, source: material?.source,
  };
  let root = sample.n;
  if (material && material.kind !== 'preset') {
    root = project.nodes[insertMaterial(project,material,stage.id)];
  } else {
    Object.assign(project.nodes,sample.nodes);
    stage.children.push(root.id);
    if (material) { root.hover = undefined; insertMaterial(project,material,root.id); }
  }
  root.name = name;
  root.hidden = false;
  const w = Number(root.style.width) || 480;
  const h = Number(root.style.height) || Number(root.style.minHeight) || 88;
  const width = Math.max(680,w+144);
  const height = Math.max(480,h+144);
  // Let percentage-sized selections resolve against the original example width.
  if (String(root.style.width).endsWith('%')) root.style.width=w;
  if (String(root.style.height).endsWith('%')) root.style.height=h;
  for (const k of ['left','top','inset','bottom','right','position']) delete root.style[k];
  root.placement = { x: Math.round((width-w)/2), y: Math.round((height-h)/2) };
  project.breakpoints = [{id:'desktop',name:'工作区',width}];
  stage.style = {width:'100%',height,background:'transparent',overflow:'hidden'};
  project.tokens.background = 'transparent';
  return { project, workshop };
}

// Reusable components have one root. Adding siblings to a leaf creates a free container.
export function ensureComponentContainer(p: ProjectDocument) {
  const stage = p.nodes[p.pages[0].rootNodeId];
  const first = p.nodes[stage.children[0]];
  if (first.component.type === 'container') return first;
  const group = createNode('container',48,48);
  group.name = p.name; group.container = 'free';
  group.style = {width:p.breakpoints[0].width-96,height:Number(stage.style.height)-96,background:'transparent'};
  first.placement.x -= 48; first.placement.y -= 48;
  group.children = [first.id]; stage.children = [group.id]; p.nodes[group.id] = group;
  return group;
}

export function publishDraft({project,workshop}: Draft, copy = false): LibraryMaterial {
  parseProject(project);
  const stage = project.nodes[project.pages[0].rootNodeId];
  if (stage.children.length !== 1) throw new Error('组件需要一个根图层');
  const node = project.nodes[stage.children[0]];
  const item = collectMaterial(project,node.id,workshop.kind);
  const name = project.name.trim();
  if (!name || name.length > 180) throw new Error('请填写 1 至 180 字的素材名称');
  item.id = !copy && workshop.originalId ? workshop.originalId : newId();
  item.name = name + (copy ? ' 副本' : '');
  item.source = workshop.source;
  if (item.rootId && item.nodes) {
    const root = item.nodes[item.rootId]; root.name = item.name; root.placement = {x:0,y:0};
    root.hidden = false;
    if (root.component.type === 'source') item.description = '交互网页 · 可编辑内部元素';
  }
  return materialSchema.parse(item);
}

export function fitWorkshop(p: ProjectDocument) {
  const stage = p.nodes[p.pages[0].rootNodeId];
  const root = p.nodes[stage.children[0]];
  if (!root) return;
  const w=Number(root.style.width)||0;
  const h=Number(root.style.height)||Number(root.style.minHeight)||0;
  const point=root.placement;
  point.x=Math.min(Math.max(12,point.x),Math.max(12,3792-w));
  point.y=Math.max(12,point.y);
  p.breakpoints[0].width=Math.min(3840,Math.max(p.breakpoints[0].width,Math.ceil(point.x+w+36)));
  stage.style.height=Math.max(Number(stage.style.height),Math.ceil(point.y+h+36));
}

export function isProtected(p: ProjectDocument, id: string, workshop: Workshop | null) {
  const parent = parentOf(p,id);
  return !parent || !!workshop && parent.id === p.pages[0].rootNodeId;
}

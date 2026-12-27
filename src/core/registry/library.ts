import { composeOwnai, ownaiMaterials } from './ownai';
import poster from '../../assets/materials/pitwall.webp?inline';
import { interactive, loadInteractive } from './interactive';
import { catalog, createCatalogItem } from './catalog';
import { finishes } from './catalog/presets';
import { z } from 'zod';
import { createNode } from './materials';
import { newId, nodeSchema, type ProjectDocument, type DesignNode } from '../schema/project';

export const materialSchema = z.object({
  id: z.string().min(1).max(128), name: z.string().min(1).max(200), kind: z.enum(['component', 'layout', 'preset']),
  description: z.string().max(1000), updatedAt: z.iso.datetime(), rootId: z.string().optional(),
  nodes: z.record(z.string(), nodeSchema).optional(), style: nodeSchema.shape.style.optional(),
  hover: nodeSchema.shape.hover, hoverDuration: nodeSchema.shape.hoverDuration,
  source: z.string().max(2000).optional(), builtin: z.boolean().default(false),
});
export type LibraryMaterial = z.infer<typeof materialSchema>;
export type MaterialSummary = Pick<LibraryMaterial, 'id' | 'name' | 'kind' | 'description' | 'source'> & {category?:string;tags?:string};
const source = 'https://ownai.icu/prompts/2132502622399676418';
export const referenceMaterials: MaterialSummary[] = [
  { id: 'ownai-pitwall', name: 'Pitwall · 3D 赛车作品集', kind: 'layout', description: '原始源码适配 · 14 张弯曲卡片 · 实时交互 · 离线资源', source },
  ...ownaiMaterials,
  ...interactive,
  { id: 'pitwall-case', name: 'Pitwall · 案例信息卡', kind: 'component', description: '根据参考重新制作，可逐层编辑标题、指标与按钮', source },
  { id: 'pitwall-grid', name: 'Pitwall · 作品索引', kind: 'layout', description: '根据参考重新制作的原生 Grid 结构，可编辑每个子组件', source },
  { id: 'pitwall-dark', name: 'Redline · 深色样式', kind: 'preset', description: '近黑底色、暖白文字与细边框', source },
  { id: 'pitwall-light', name: 'Redline · 浅色样式', kind: 'preset', description: '暖白底色、墨色文字与细边框', source },
  { id: 'alpine-hero', name: 'Alpine · 雪山住宅首屏', kind: 'layout', description: '按参考重建的原生图层 · 实际站点图片 · 可编辑标题与导航', source: 'https://ownai.icu/prompts/2132501617830313985' },
];

export const builtInMaterials:MaterialSummary[] = [...referenceMaterials, ...catalog, ...finishes];
const byId=new Map(builtInMaterials.map(m=>[m.id,m]));

export async function loadReference(id: string): Promise<LibraryMaterial> {
  const summary = byId.get(id); if (!summary) throw new Error('素材不存在');
  const base = { ...summary, updatedAt: summary.category ? '2026-12-27T00:00:00.000Z' : '2026-12-20T00:00:00.000Z', builtin: true };
  const item=createCatalogItem(base);
  if(item)return item;
  if (ownaiMaterials.some(m => m.id === id)) return composeOwnai(base);
  if (summary.kind === 'preset') return { ...base, style: { background: id.endsWith('dark') ? '#0d0809' : '#f5f3f2', color: id.endsWith('dark') ? '#f5f3f2' : '#151112', border: '1px solid #77777744', borderRadius: 16 } };
  const nodes: Record<string, DesignNode> = {};
  const add = (type: DesignNode['component']['type'], parent?: DesignNode, props = {}, style = {}) => {
    const node = createNode(type, 0, 0); node.props = { ...node.props, ...props }; node.style = { ...node.style, ...style };
    nodes[node.id] = node; parent?.children.push(node.id); return node;
  };
  if (id === 'alpine-hero') {
    const root = add('container', undefined, {}, { width: 1080, height: 760, padding: 0, background: '#1d2f57', overflow: 'hidden' });
    root.container = 'free'; root.name = summary.name; root.props.sourceUrl = summary.source!;
    const hero = add('image', root, { src: (await import('../../assets/materials/alpine-hero.txt?raw')).default, alt: 'Alpine Tower Ride 雪山住宅塔楼' }, { width: '100%', height: '100%', objectFit: 'cover' }); hero.name = '雪山塔楼照片';
    const shade = add('container', root, {}, { width: '100%', height: '100%', minHeight: 0, padding: 0, background: 'linear-gradient(180deg,#172b5f66,transparent 45%,#101d43bb)', pointerEvents: 'none' }); shade.name = '画面遮罩';
    add('text', root, { text: 'LUXURY ALPINE LIVING' }, { width: 250, fontSize: 10, letterSpacing: 2, color: '#ffffff', fontWeight: 600 }).placement = { x: 42, y: 25 };
    const brand = add('text', root, { text: 'HALDEN PEAKS' }, { width: 320, fontSize: 28, color: '#ffffff', fontFamily: 'Georgia, serif', fontWeight: 400 }); brand.placement = { x: 40, y: 46 };
    const nav = add('container', root, {}, { width: 480, height: 42, minHeight: 0, padding: 0, gap: 8, background: 'transparent', flexDirection: 'row' }); nav.placement = { x: 370, y: 42 };
    ['Chalets', 'Amenities', 'Architecture', 'Gallery'].forEach(text => add('button', nav, { text }, { width: 112, height: 40, background: 'transparent', color: '#ffffff', fontSize: 12 }));
    add('button', root, { text: 'BOOK A VIEWING ↗' }, { width: 166, height: 40, fontSize: 10, letterSpacing: 1, background: '#b9acd8', color: '#1f2f5c' }).placement = { x: 875, y: 42 };
    const title = add('text', root, { text: 'Upper Valley\nLIVE ABOVE THE PINES.' }, { width: 980, fontSize: 54, lineHeight: 1.35, color: '#ffffff', fontFamily: 'Georgia, serif', fontWeight: 400 }); title.placement = { x: 40, y: 130 }; title.responsive.mobile = { width: 342, left: 24, top: 140, fontSize: 38 };
    add('text', root, { text: 'VALLEY LEVEL\n01 / 48' }, { width: 250, color: '#ffffff', fontSize: 20, lineHeight: 1.7 }).placement = { x: 40, y: 650 };
    add('button', root, { text: 'EXPLORE THE CHALETS ↓' }, { width: 225, height: 48, background: '#ffffffee', color: '#1f2f5c', fontSize: 11, letterSpacing: 1 }).placement = { x: 815, y: 665 };
    brand.responsive.mobile = { left: 24, top: 42, width: 300, fontSize: 25 }; nav.responsive.mobile = { display: 'none' };
    root.responsive.mobile = { width: 390, height: 760 };
    return { ...base, rootId: root.id, nodes };
  }
  if (interactive.some(m => m.id === id)) return { ...await loadInteractive(id), ...base };
  if (id === 'ownai-pitwall') {
    const root = add('source', undefined, { html: (await import('../../assets/materials/pitwall.html?raw')).default, poster, variables: '{}', sourceUrl: source }, { width: 1080, height: 760 });
    root.name = summary.name; root.props.sourceUrl = summary.source!; return { ...base, rootId: root.id, nodes };
  }
  const root = add('container', undefined, {}, { width: id === 'pitwall-grid' ? 980 : 420, height: id === 'pitwall-grid' ? 620 : 540, padding: 28, gap: 22, background: '#0d0809', color: '#f5f3f2', border: '1px solid #ffffff20', borderRadius: 18 });
  root.name = summary.name; root.props.sourceUrl = summary.source!;
  if (id === 'pitwall-case') {
    add('text', root, { text: 'CASE 01 / 14 · 2026' }, { width: '100%', fontSize: 11, letterSpacing: 2, color: '#bfb8b7' });
    add('text', root, { text: 'Night Apex' }, { width: '100%', fontSize: 50, fontWeight: 800, color: '#f5f3f2', lineHeight: 1 });
    add('text', root, { text: 'Late brake.\nEarly apex.' }, { width: '100%', fontSize: 24, color: '#e52c50' });
    add('text', root, { text: '赛车品牌视觉与数字体验。\n在这里写下你的项目故事。' }, { width: '100%', fontSize: 15, lineHeight: 1.8, color: '#bfb8b7' });
    const stats = add('container', root, {}, { width: '100%', minHeight: 80, padding: 0, background: 'transparent', flexDirection: 'row', gap: 24 });
    add('text', stats, { text: '24M\nIMPRESSIONS' }, { width: 160, fontSize: 24, color: '#f5f3f2' });
    add('text', stats, { text: '+38%\nENGAGEMENT' }, { width: 160, fontSize: 24, color: '#f5f3f2' });
    add('button', root, { text: 'Full case study ↗' }, { width: '100%', background: '#f5f3f2', color: '#151112', borderRadius: 24 });
  } else {
    root.container = 'grid'; root.style.gridTemplateColumns = 'repeat(3, 1fr)'; root.style.gridTemplateRows = '1fr 1fr'; root.style.gap = 18;
    ['Night Apex', 'Flagfall', 'Overdrive', 'Pit Lane', 'Redline', 'Momentum'].forEach((name, index) => {
      const card = add('container', root, {}, { width: '100%', minWidth: 0, minHeight: 0, padding: 22, gap: 16, justifyContent: 'space-between', background: ['#d5244a', '#ece8e2', '#b5b19e'][index % 3], borderRadius: 12 });
      card.name = name;
      add('text', card, { text: `0${index + 1} / CAMPAIGN` }, { width: '100%', fontSize: 11, color: '#211b1c', letterSpacing: 2 });
      add('text', card, { text: name }, { width: '100%', fontSize: 38, lineHeight: 1, color: '#211b1c', fontWeight: 800 });
      add('button', card, { text: 'View campaign ↗' }, { width: '100%', background: '#111111', color: '#faf5f2', borderRadius: 24 });
    });
    root.responsive.mobile = { width: 342, height: 1600, gridTemplateColumns: '1fr', gridTemplateRows: 'repeat(6, 1fr)' };
  }
  return { ...base, rootId: root.id, nodes };
}

function visualStyle(style: DesignNode['style']) {
  return Object.fromEntries(Object.entries(style).filter(([key]) => /^(background|color|border|outline|boxShadow|text|font|letterSpacing|lineHeight|wordSpacing|opacity|filter|backdropFilter|mixBlendMode|objectFit)/.test(key)));
}

export function collectMaterial(project: ProjectDocument, nodeId: string, kind: 'component' | 'layout' | 'preset'): LibraryMaterial {
  const root = project.nodes[nodeId]; if (!root) throw new Error('请先选择组件');
  const nodes: Record<string, DesignNode> = {};
  const visit = (id: string) => { const copy = structuredClone(project.nodes[id]); delete copy.props.pageId; nodes[id] = copy; copy.children.forEach(visit); };
  if (kind !== 'preset') visit(nodeId);
  return { id: newId(), name: `${root.name}${kind === 'preset' ? ' · 样式' : ''}`, kind, description: kind === 'preset' ? '从设计中保存的外观样式' : `${Object.keys(nodes).length} 个可编辑组件`, updatedAt: new Date().toISOString(), builtin: false,
    ...(kind === 'preset' ? { style: visualStyle(root.style), hover: root.hover, hoverDuration: root.hoverDuration } : { nodes, rootId: nodeId }) };
}

export function insertMaterial(project: ProjectDocument, material: LibraryMaterial, targetId: string, x = 24, y = 24) {
  if (material.kind === 'preset') {
    if (!project.nodes[targetId]) throw new Error('请先选择要应用样式的组件');
    Object.assign(project.nodes[targetId].style, visualStyle(material.style ?? {}));
    if (material.hover) {
      project.nodes[targetId].hover = visualStyle(material.hover);
      project.nodes[targetId].hoverDuration = material.hoverDuration;
    }
    return targetId;
  }
  const parent = project.nodes[targetId]; if (parent?.component.type !== 'container') throw new Error('素材需要放入容器');
  if (!material.rootId || !material.nodes?.[material.rootId]) throw new Error('素材内容无效');
  const seen = new Set<string>();
  const clone = (id: string, depth = 0): string => {
    if (seen.has(id) || depth > 80 || !material.nodes![id] || seen.size > 10000) throw new Error('素材结构无效');
    seen.add(id); const copy = structuredClone(material.nodes![id]); copy.id = newId(); delete copy.props.pageId;
    copy.children = copy.children.map(child => clone(child, depth + 1)); project.nodes[copy.id] = copy; return copy.id;
  };
  const id = clone(material.rootId);
  const root=project.nodes[id];
  for(const style of [root.style,...Object.values(root.responsive)]) {
    for(const key of ['position','top','left','right','bottom','inset']) delete style[key];
  }
  root.placement = { x, y };
  parent.children.push(id);
  return id;
}

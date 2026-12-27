import { newId, type ComponentType, type DesignNode, type ProjectDocument } from '../schema/project';

export const materials: { type: ComponentType; name: string; en: string; description: string }[] = [
  { type: 'container', name: '布局容器', en: 'FRAME', description: '自由 / Flex / Grid' },
  { type: 'text', name: '文字', en: 'TEXT', description: '标题、段落与标签' },
  { type: 'image', name: '图片', en: 'IMAGE', description: '本地图片与图形' },
  { type: 'button', name: '按钮', en: 'BUTTON', description: '链接与页面跳转' },
  { type: 'input', name: '输入控件', en: 'INPUT', description: '表单、下拉与滑块' },
  { type: 'shader', name: '流体光场', en: 'SHADER', description: '可定格的 WebGL 效果' },
  { type: 'source', name: '高级网页', en: 'SOURCE', description: '隔离运行的离线网页素材' },
];

export const posterImage = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="700" viewBox="0 0 800 700"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#cccbbd"/><stop offset="1" stop-color="#8d948a"/></linearGradient><pattern id="p" width="38" height="38" patternUnits="userSpaceOnUse"><path d="M0 0V38M0 0H38" fill="none" stroke="#444b43" stroke-opacity=".25"/></pattern></defs><path fill="url(#a)" d="M0 0h800v700H0z"/><circle cx="600" cy="140" r="65" fill="#ebeddc"/><path d="M150 700V200L450 80l180 120v500" fill="#d9d9c8"/><path d="M450 80v620h180V200z" fill="#9ca68e"/><path d="M180 260h230v440H180z" fill="#505b4e"/><path fill="url(#p)" d="M180 260h230v440H180z"/><path d="M465 260h145v260H465z" fill="#6c785f"/><path d="M0 600l150-60v160H0z" fill="#343e32"/><path d="M630 560l170-60v200H630z" fill="#69745f"/><text x="40" y="660" fill="#e9ebdf" font-family="sans-serif" font-size="16" letter-spacing="5">SPACES / 001</text></svg>`)}`;

export function createNode(type: ComponentType, x = 24, y = 24): DesignNode {
  const node: DesignNode = {
    id: newId(), component: { type, version: 1 }, name: materials.find(m => m.type === type)!.name,
    children: [], props: {}, placement: { x, y }, style: {}, responsive: {}, hidden: false, locked: false,
    motion: { enabled: false, duration: 3, distance: 16, delay: 0 },
  };
  if (type === 'container') { node.container = 'flex'; node.style = { width: 300, minHeight: 160, padding: 24, gap: 16, flexDirection: 'column', background: '#e7e7df', borderRadius: 0 }; }
  if (type === 'text') { node.props.text = '从一个想法开始。'; node.style = { width: 280, fontSize: 28, color: '#242621', lineHeight: 1.35, fontWeight: 500 }; }
  if (type === 'image') { node.props = { src: posterImage, alt: '几何建筑插画' }; node.style = { width: 300, height: 240, objectFit: 'cover' }; }
  if (type === 'button') { node.props = { text: '开始探索 ↗', pageId: '' }; node.style = { width: 156, height: 48, background: '#242621', color: '#f4f4eb', fontSize: 14, borderRadius: 0 }; }
  if (type === 'input') {
    node.props = { fieldType: 'text', text: '请输入内容', options: '选项一\n选项二\n选项三' };
    node.style = { width: 300, height: 48, padding: '0 12px', color: '#232722', background: '#fff', border: '1px solid #c1c7be', borderRadius: 10, fontSize: 14 };
  }
  if (type === 'shader') { node.props = { color: '#c9d7a1', speed: 1, intensity: 1 }; node.style = { width: 300, height: 240, background: '#20251d', overflow: 'hidden' }; }
  if (type === 'source') { node.props = { html: '<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#161616;color:#eee;display:grid;place-content:center;height:100vh;font-family:sans-serif">从素材库插入高级网页</body></html>', variables: '{}' }; node.style = { width: 960, height: 640, overflow: 'hidden' }; }
  return node;
}

export function createProject(name: string, example = false): ProjectDocument {
  const root = createNode('container', 0, 0);
  root.name = '页面画布'; root.container = 'free';
  root.style = { width: '100%', height: 820, background: '#edeee7', color: '#242621', overflow: 'hidden' };
  const now = new Date().toISOString();
  const project: ProjectDocument = {
    schemaVersion: 1, id: newId(), name, revision: 0, createdAt: now, updatedAt: now,
    pages: [{ id: newId(), name: '首页', route: '/', rootNodeId: root.id }], nodes: { [root.id]: root },
    breakpoints: [{ id: 'desktop', name: '桌面', width: 1080 }, { id: 'tablet', name: '平板', width: 768 }, { id: 'mobile', name: '手机', width: 390 }],
    tokens: { background: '#edeee7', foreground: '#242621', accent: '#d4e6a4' }, duration: 8,
  };
  if (!example) return project;
  function add(type: ComponentType, parent: DesignNode, style: DesignNode['style'], props: DesignNode['props'] = {}, pos = [0, 0]) {
    const node = createNode(type, pos[0], pos[1]);
    node.style = { ...node.style, ...style }; node.props = { ...node.props, ...props };
    project.nodes[node.id] = node; parent.children.push(node.id); return node;
  }
  add('text', root, { width: 500, fontSize: 13, letterSpacing: 3, color: '#666b60' }, { text: 'INDEPENDENT DESIGN STUDIO / 2026' }, [44, 34]);
  add('text', root, { width: 650, fontSize: 76, fontWeight: 500, lineHeight: 1.08, letterSpacing: -4 }, { text: 'Less, but\nbetter.' }, [40, 88]);
  const caption = add('text', root, { width: 300, fontSize: 15, lineHeight: 1.9, color: '#6d7267' }, { text: '留一点空白，给下一个想法。\n将灵感、结构与细节，组合成你的界面。' }, [715, 160]);
  caption.motion = { enabled: true, duration: 4, distance: 12, delay: 0 };
  caption.responsive.mobile = { left: 24, top: 200, width: 342, fontSize: 12 };
  const headline = project.nodes[root.children[1]];
  headline.responsive.mobile = { left: 24, top: 80, width: 342, fontSize: 50, letterSpacing: -2 };
  project.nodes[root.children[0]].responsive.mobile = { left: 24, top: 28, width: 342, fontSize: 9 };
  const grid = add('container', root, { width: 992, height: 420, padding: 0, gap: 14, gridTemplateColumns: '1.2fr 1fr 1fr', background: 'transparent' }, {}, [44, 310]);
  grid.name = 'Bento 网格'; grid.container = 'grid';
  const image = add('image', grid, { width: '100%', height: '100%', minWidth: 0 }); image.name = '建筑插画';
  const stack = add('container', grid, { width: '100%', height: '100%', minWidth: 0, padding: 0, gap: 14, background: 'transparent', flexDirection: 'column' }); stack.name = '纵向卡片';
  const metric = add('container', stack, { width: '100%', flex: 1, minHeight: 0, padding: 26, background: '#d6e2b8', justifyContent: 'space-between' }); metric.name = '数字卡片';
  add('text', metric, { width: '100%', fontSize: 11, letterSpacing: 2 }, { text: 'MADE WITH INTENTION' });
  add('text', metric, { width: '100%', fontSize: 60, letterSpacing: -3 }, { text: '100%' });
  add('text', metric, { width: '100%', fontSize: 12, color: '#616b4e' }, { text: '属于你的设计自由' });
  add('shader', stack, { width: '100%', height: 185, flexShrink: 0 }, { color: '#c8d6a2' }).name = '流体光场';
  const note = add('container', grid, { width: '100%', height: '100%', minWidth: 0, padding: 26, background: '#252923', color: '#f1f1e8', justifyContent: 'space-between' }); note.name = '设计宣言';
  add('text', note, { width: '100%', fontSize: 12, color: '#b6bcac', letterSpacing: 2 }, { text: 'A LITTLE SPACE\nFOR BIG IDEAS.' });
  add('text', note, { width: '100%', fontSize: 31, lineHeight: 1.4, color: '#edf0e4', fontWeight: 400 }, { text: '好的界面，\n从清晰的\n结构开始。' });
  add('button', note, { width: '100%', background: '#e9eddf', color: '#252923' }, { text: '发现更多 ↗' });
  add('text', root, { width: 500, fontSize: 11, color: '#898f81', letterSpacing: 1 }, { text: 'FORM / EXPERIMENT 001                                      BUILT BY YOU' }, [44, 770]);
  root.responsive.mobile = { height: 1320 };
  grid.responsive.mobile = { left: 24, top: 290, width: 342, height: 920, gridTemplateColumns: '1fr', gridTemplateRows: '250px 300px 340px' };
  return project;
}

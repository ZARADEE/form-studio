import type { LibraryMaterial, MaterialSummary } from './library';
import { createNode } from './materials';
import type { DesignNode } from '../schema/project';
import track from '../../assets/materials/track.webp?inline';

const bento = '2091032033415962625';
const pricing = '2130681794729115649';
const items: [string, string, MaterialSummary['kind'], string, string][] = [
  ['bento-board', 'Bento · 设计工作室数据墙', 'layout', '三列错落网格，拆分为六个区块，手机端自动重排', bento],
  ['pricing', 'Mono · 三档定价对比', 'layout', '独立的价格、权益与按钮图层，可分别配置跳转', pricing],
  ['track', 'Pitwall · 赛车海报', 'component', '原图与渐变遮罩分层，独立编辑赛事标题', '2132502622399676418'],
  ['bento-growth', 'Bento · 像素增长曲线', 'component', '数字、坐标和点阵图可分别编辑', bento],
  ['bento-orbit', 'Bento · 轨道指标', 'component', '同心轨道、图标与效率指标', bento],
  ['pricing-card', 'Mono · 专业版方案卡', 'component', '高亮方案卡，支持修改权益与行动按钮', pricing],
];
export const ownaiMaterials: MaterialSummary[] = items.map(([id, name, kind, description, key]) =>
  ({ id, name, kind, description, source: 'https://ownai.icu/prompts/' + key }));

type Style = DesignNode['style'];
export async function composeOwnai(base: LibraryMaterial) {
  const nodes: Record<string, DesignNode> = {};
  const add = (parent: DesignNode | undefined, name: string, style: Style, type: DesignNode['component']['type'] = 'container', text = '') => {
    const n = createNode(type, 0, 0);
    n.name = name;
    n.style = { width: '100%', minHeight: 0, ...style };
    if (type === 'text' || type === 'button') n.props.text = text;
    nodes[n.id] = n;
    parent?.children.push(n.id);
    return n;
  };
  const label = (parent: DesignNode, text: string, fontSize: number, style: Style = {}) =>
    add(parent, text.split('\n')[0].slice(0, 30), { fontSize, lineHeight: 1.2, ...style }, 'text', text);
  const card = (parent: DesignNode | undefined, name: string, height: number, background: string, color = '#171717') =>
    add(parent, name, { width: parent ? '100%' : 344, height, background, color, padding: 28, gap: 12, overflow: 'hidden' });
  function growth(parent?: DesignNode) {
    const n = card(parent, '增长曲线', 435, '#ededeb');
    label(n, '32M +', 46, { letterSpacing: -2 });
    label(n, 'Revenue generated for our clients', 14);
    const plot = add(n, '点阵图', { height: 178, marginTop: 'auto', flexDirection: 'row', gap: 3, alignItems: 'flex-end' });
    const values = [1,2,2,3,3,4,5,6,5,7,7,8,9,9,10,11,12,12,14,14,15,16,16,18];
    values.forEach((v, i) => add(plot, '数据点 ' + (i + 1), { flex: 1, height: 24, marginBottom: v * 8, background: 'repeating-linear-gradient(#191919 0 6px,transparent 6px 9px)' }));
    label(n, '2018             2020             2022             2024', 11, { whiteSpace: 'pre', color: '#696968' });
    return n;
  }
  function orbit(parent?: DesignNode) {
    const n = card(parent, '效率指标', 356, '#e0e0df');
    n.style.alignItems = 'center';
    const ring = add(n, '同心轨道', { width: 176, height: 176, border: '1px solid #aaa', borderRadius: '50%', alignItems: 'center', justifyContent: 'center' });
    const center = add(ring, '内环', { width: 114, height: 114, border: '1px solid #aaa', borderRadius: '50%', alignItems: 'center', justifyContent: 'center' });
    label(center, '✳', 32, { width: 52, height: 52, lineHeight: '52px', background: '#191919', color: '#fff', textAlign: 'center' });
    for (const [left, top] of [[13, 26], [146, 29], [110, 158]]) add(ring, '轨道标记', { position: 'absolute', left, top, width: 16, height: 16, background: '#191919' });
    label(n, '5x', 46, { textAlign: 'center', marginTop: 'auto' });
    label(n, 'Faster from idea to launch', 14, { textAlign: 'center' });
    return n;
  }
  function tier(index: number, parent?: DesignNode) {
    const featured = index === 1;
    const n = card(parent, ['Starter','Professional','Enterprise'][index], 468, '#fff');
    Object.assign(n.style, { borderRadius: 14, border: featured ? '2px solid #171717' : '1px solid #ddd', textAlign: 'center', boxShadow: featured ? '0 14px 26px #00000010' : 'none' });
    label(n, n.name.toUpperCase(), 12, { letterSpacing: 2, marginTop: 16 });
    label(n, ['US$50','US$99','US$299'][index], 45, { letterSpacing: -2, fontWeight: 700 });
    label(n, 'per month', 13, { color: '#777' });
    label(n, [['Up to 10 projects','Basic analytics','Community support'],['Unlimited projects','Advanced analytics','Priority support','Custom integrations'],['Everything in Professional','Dedicated manager','Custom contracts','SSO authentication','SLA agreement']][index].map(s => '✓   ' + s).join('\n'), 14, { textAlign: 'left', lineHeight: 2.2, marginTop: 15 });
    add(n, '方案按钮', { marginTop: 'auto', height: 44, border: '1px solid #dedede', borderRadius: 9, background: featured ? '#111' : '#fff', color: featured ? '#fff' : '#111', fontSize: 14 }, 'button', ['Free trial','Get started','Contact sales'][index]);
    return n;
  }
  let root: DesignNode;
  switch (base.id) {
    case 'track': {
      root = card(undefined, '海报', 432, '#141414', '#fff');
      const image = add(root, '赛道照片', { position: 'absolute', inset: 0, height: '100%' }, 'image');
      image.props = { src: track, alt: 'Pitwall' };
      add(root, '遮罩', { position: 'absolute', inset: 0, height: '100%', background: 'linear-gradient(#100a0b66, transparent 38%, #100a0bf2)', pointerEvents: 'none' });
      label(root, '01    /    RACE WEEKEND', 11, { letterSpacing: 3 });
      label(root, 'NIGHT\nAPEX.', 58, { fontWeight: 900, letterSpacing: -3, lineHeight: 0.9, marginTop: 'auto' });
      label(root, 'PITWALL    /    MOTORSPORT', 11, { letterSpacing: 2 });
      break;
    }
    case 'bento-growth': root = growth(); break;
    case 'bento-orbit': root = orbit(); break;
    case 'pricing-card': root = tier(1); break;
    case 'pricing': {
      root = add(undefined, base.name, { width: 1080, height: 680, padding: 40, gap: 42, background: '#fafafa', color: '#171717' });
      const title = label(root, 'Simple, transparent pricing', 42, { fontWeight: 700, textAlign: 'center', letterSpacing: -1.5 });
      title.responsive.mobile = { fontSize: 30 };
      const row = add(root, '定价方案', { gap: 18, gridTemplateColumns: 'repeat(3,minmax(0,1fr))' });
      row.container = 'grid';
      row.responsive.mobile = { gridTemplateColumns: '1fr' };
      root.responsive.mobile = { height: 1620, padding: 20 };
      [0,1,2].forEach(i => tier(i, row));
      break;
    }
    default: {
      root = add(undefined, base.name, { width: 1080, height: 808, padding: 30, background: '#191919', gap: 14, gridTemplateColumns: 'repeat(3,minmax(0,1fr))' });
      root.container = 'grid';
      root.responsive.mobile = { gridTemplateColumns: '1fr', height: 2308, padding: 18 };
      const [left, middle, right] = ['品牌与增长','效率与客户','服务与规模'].map(s => add(root, s, { gap: 14 }));
      const intro = card(left, '品牌宣言', 299, 'transparent', '#fafafa');
      intro.style.justifyContent = 'flex-end';
      label(intro, 'WHY US?', 11, { letterSpacing: 3, marginBottom: 10 });
      label(intro, 'Seamless', 36, { letterSpacing: -1.4 });
      label(intro, 'Brand, Identity\nand Web', 32, { color: '#969696', letterSpacing: -1.2 });
      growth(left);
      orbit(middle);
      const photo = card(middle, '客户评价', 378, '#2a2a2a', '#fff');
      const img = add(photo, '建筑项目', { position: 'absolute', inset: 0, height: '100%', opacity: 0.48 }, 'image');
      img.props = { src: (await import('../../assets/materials/alpine-hero.txt?raw')).default, alt: 'Alpine' };
      label(photo, '★★★★★    4.9 / 5', 13, { textAlign: 'right' });
      label(photo, '100 +', 47, { marginTop: 'auto' });
      label(photo, 'Long-term clients worldwide', 14);
      const copy = card(right, '关于我们', 299, '#242424', '#c9c9c9');
      label(copy, '↗', 26, { textAlign: 'right' });
      label(copy, 'We build visual identities that connect strategy, design and code.\n\nOne team, from the very first sketch to your next launch.', 16, { lineHeight: 1.55, marginTop: 'auto' });
      const total = card(right, '项目规模', 435, '#c7c7c5');
      label(total, '▪  ■   ▫ ▪  ■ ▪', 33, { textAlign: 'right' });
      label(total, '200 +', 46, { marginTop: 63 });
      label(total, 'Projects delivered across\nthree continents.', 16, { lineHeight: 1.5 });
    }
  }
  root.name = base.name;
  root.props.sourceUrl = base.source!;
  return { ...base, rootId: root.id, nodes };
}

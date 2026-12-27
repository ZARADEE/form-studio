import type { MaterialSummary } from './library';

const details = [
  ['plant','Botanical · ASCII 植物登录页','点阵、抖动、色调与蒙版调节','2136481254587518977','a9acef3f398a0aaf7130b4561b507f6fc99e616d60896e9f0cccdb3183ef73cb'],
  ['jelly','Jellyfish · 深海指令台','实时字符水母、快捷指令与本地输入演示','2136481182520987650','993e462d91f27fb0def5ee67b0eed3a2b6f7043f97fbf911fc2cbc26a88f8539'],
  ['shark','Shark · 墨白对话台','游动的字符鲨鱼、输入框与历史面板','2136481201672179713','6114c42f17f4e471ee5d7005185ae58ed6034a809a2d5d7ea3f1f28f13527e52'],
  ['darkroom','Darkroom · 暗室调色台','调色预设、直方图、卷帘对比与复位','2132836069076938753','dafaf42729faddc4512ce2fafa98d167dcad79d0612a5a2f66d225fb4a60e724'],
];
export const interactive: MaterialSummary[] = details.map(([id,name,description,key]) =>
  ({ id, name, description: '源码适配 · ' + description, kind:'layout', source: 'https://ownai.icu/prompts/' + key }));

// Exact matches can use the bundled offline edition. Modified files go through the regular importer.
export async function matchingEdition(raw: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw.replace(/\r\n/g,'\n').trim()));
  const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('');
  if (hash === '80dd8ebe9a1222bb2710a4fc24277ef8b89ead4404d7c76e64d38a03649f8d5e') return 'ownai-pitwall';
  if (hash === 'de669a7c16fd10eeec72f21d127041deedbd8ef08431d8e3510339863deb57b7') throw new Error('Alpine 的完整飞行序列需要外部资源。可在素材库使用 Alpine 原生首屏。');
  return details.find(item => item[4] === hash)?.[0];
}

const covers = {
  plant: () => import('../../assets/materials/plant.webp?inline'),
  jelly: () => import('../../assets/materials/jelly.webp?inline'),
  shark: () => import('../../assets/materials/shark.webp?inline'),
  darkroom: () => import('../../assets/materials/darkroom.webp?inline'),
};

export async function loadInteractive(id: string) {
  const [{sourceMaterial}, {default: html}, {default: poster}] = await Promise.all([
    import('./sourceImport'), import(`../../assets/materials/${id}.html?raw`), covers[id as keyof typeof covers](),
  ]);
  const summary = interactive.find(m => m.id === id)!;
  const result = sourceMaterial(html, summary.name);
  const root = result.nodes![result.rootId!];
  root.props.poster = poster;
  root.props.sourceUrl = summary.source!;
  return result;
}

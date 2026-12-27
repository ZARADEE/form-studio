import type { LibraryMaterial, MaterialSummary } from '../library';
import { materialize, type Recipe } from './parts';
import { metrics, daily } from './dashboards';
import { commerce, editorial } from './commerce';
import { fields, forms, people } from './forms';
import { actions, feedback, navigation, promotion } from './interface';
import { layouts } from './layouts';
import { finishes } from './presets';

const collections: [string,string,Recipe[]][] = [
  ['数据图表','dashboard chart kpi 数据 指标 统计',metrics],
  ['日程效率','task calendar time 日历 任务 效率',daily],
  ['电商交易','shop ecommerce price product 购物 订单',commerce],
  ['内容媒体','media article music 文章 杂志 内容',editorial],
  ['表单输入','input form 表单 输入框',forms],
  ['基础控件','input form 表单 输入框 控件',fields],
  ['个人社交','social user profile 用户 头像 社交',people],
  ['导航菜单','navigation tabs menu 导航栏 菜单',navigation],
  ['状态反馈','alert toast dialog 状态 消息 通知',feedback],
  ['营销推广','marketing cta faq 营销 活动',promotion],
  ['操作按钮','button action hover 悬停 按钮',actions],
  ['页面区块','layout page grid 布局 页面 响应式',layouts],
];
const designs = new Map<string,Recipe[3]>();
export const catalog:MaterialSummary[] = collections.flatMap(([category,tags,recipes])=>
  recipes.map(([key,name,description,piece,ref]):MaterialSummary=>{
    const id='form-'+key;
    designs.set(id,piece);
    return {id,name,category,description,tags:tags+' '+String(piece.props?.fieldType??''),kind:recipes===layouts?'layout':'component',
      ...(ref?{source:'https://ownai.icu/prompts/'+ref}:{})};
  }));
const styles = new Map(finishes.map(p=>[p.id,p]));
export function createCatalogItem(base:LibraryMaterial) {
  const design=designs.get(base.id);
  if(design)return materialize(base,design);
  const finish=styles.get(base.id);
  if(finish)return {...base,style:{...finish.style},hover:finish.hover && {...finish.hover},hoverDuration:finish.hoverDuration};
}
export function swatch(id:string) { return styles.get(id)?.style; }
export function categoryOf(m:MaterialSummary){
  return m.category || ('updatedAt' in m ? '我的素材' : m.kind==='preset'?'界面配色':m.kind==='component'?'案例组件':'参考布局');
}
const kinds = {preset:'样式 style preset',layout:'布局 layout',component:'组件 component'};
export function matches(m:MaterialSummary,query:string) {
  const haystack=[m.name,m.description,m.tags,m.source,kinds[m.kind],categoryOf(m),m.id,m.source?'OwnAI':'',m.kind==='preset'?'外观':'' ].join(' ').toLowerCase();
  return query.toLowerCase().trim().split(/\s+/).every(word=>haystack.includes(word));
}
export function categories(items:MaterialSummary[]) {
  const counts = new Map<string,number>();
  for(const item of items) {
    const key=categoryOf(item);
    counts.set(key,(counts.get(key)||0)+1);
  }
  return [...counts.entries()];
}

// Build a review queue from the visible OwnAI free list. Retain only resource titles,
// categories and visible actions. The UI text snapshots stay in .research.
import fs from 'node:fs/promises';

const visible = await fs.readFile('.research/ownai-visible.txt','utf8');
const catalog = await fs.readFile('.research/catalog.html','utf8');
if (!visible.includes('ControlType.Text 全部资源') || /ControlType.Button 加载(更多|中)/.test(visible)) {
  throw new Error('请使用已加载到末页的免费目录记录');
}
const links = new Map();
for (const [,id,title] of catalog.matchAll(/href="\/prompts\/(\d+)">([^<]*)<\/a>/g)) {
  links.set(title, links.has(title) ? null : id);
}
const reviewed = new Map([
  ['Pitwall',['2132502622399676418','已适配 6 项','全片 420 帧']],
  ['Alpine Tower Ride',['2132501617830313985','已重建首屏','文件待重取']],
  ['植物 ASCII 参数调色与透明登录面板',['2136481254587518977','已适配','未取得视频文件']],
  ['深海 ASCII 水母指令型 AI 工作台',['2136481182520987650','已适配','待核验']],
  ['墨白 ASCII 锤头鲨极简 AI 提示词台',['2136481201672179713','已适配','待核验']],
  ['极简暗室修图与卷帘调色工作台',['2132836069076938753','已适配','缓冲后回退静态图']],
]);
const headers = ['序号','目录标题','分类','显示源码下载','显示提示词复制','组件进度','视频进度','详情链接','链接依据'];
const rows = visible.replace(/\r/g,'').split('\nControlType.Button 查看 ').slice(1).map((block,i) => {
  const title = block.split('\n')[0].trim();
  const category = [...block.matchAll(/^ControlType.Text (.*)$/gm)][1]?.[1];
  const review = reviewed.get(title);
  const id = review?.[0] || links.get(title);
  return [i+1,title,category,block.includes('ControlType.Button 下载源码')?'是':'否',
    block.includes('ControlType.Button 复制提示词')?'是':'否',review?.[1] ?? '待处理', review?.[2] ?? '待核验',
    id ? 'https://ownai.icu/prompts/'+id : '', review ? '已核对详情' : id ? '公开目录同名匹配，待核对' : '待核对'];
});
if (!rows.length || rows.some(row=>!row[2] || row[4]==='否') || new Set(rows.map(row=>row[1])).size!==rows.length) {
  throw new Error('条目缺字段或存在同名条目，需人工核对');
}
const csv = value => {
  const text = String(value);
  return '"' + (/^[=+\-@\t\r]/.test(text) ? "'" : '') + text.replaceAll('"','""') + '"';
};
await fs.writeFile('docs/ownai-free.csv','\ufeff'+[headers,...rows].map(row=>row.map(csv).join(',')).join('\r\n')+'\r\n');
console.log({titles:rows.length, downloadButtons:rows.filter(row=>row[3]==='是').length, matched:rows.filter(row=>row[7]).length, reviewed:rows.filter(row=>row[5]!=='待处理').length});

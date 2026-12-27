import { useStudio } from '../../app/store';
import type { DesignNode } from '../../core/schema/project';
import { effectiveStyle } from '../../core/renderer/ProjectRenderer';
import { place,resize,writeStyle } from './geometry';
import { Gauge } from './Appearance';

export function LayoutPanel({node,doc}:{node:DesignNode;doc:Document|null}) {
  const {commit,breakpoint:bp}=useStudio();
  const style=effectiveStyle(node,bp);
  const flex=node.container==='flex';
  const horizontal=style.flexDirection==='row';
  const distribution=String(style.justifyContent ?? 'flex-start');
  const cross=String(style.alignItems ?? 'stretch');
  const positions=['flex-start','center','flex-end'];
  const gap=parseInt(String(style.gap))||0;
  function change(patch:DesignNode['style']) {
    commit(p=>writeStyle(p.nodes[node.id],bp,patch));
  }
  function changeLayout(mode:'free'|'flex'|'grid') {
    if(mode===node.container)return;
    const childBoxes=node.children.map(id=>({id,el:doc?.querySelector<HTMLElement>('[data-node-id="'+id+'"]')}));
    commit(p=>{
      const parent=p.nodes[node.id];
      parent.container=mode;
      if(mode==='free') {
        for(const {id,el} of childBoxes) {
          if(!el || !el.offsetWidth)continue;
          const child=p.nodes[id];
          place(child,'desktop',el.offsetLeft,el.offsetTop);
          resize(child,'desktop',el.offsetWidth,el.offsetHeight);
          if(child.style.position==='relative')delete child.style.position;
        }
      }
      if(mode!=='free' && !parent.style.gap) parent.style.gap=12;
      if(mode==='grid' && !parent.style.gridTemplateColumns) parent.style.gridTemplateColumns='repeat(2,minmax(0,1fr))';
    });
  }
  return <section className="property-section layout-panel">
    <h3>容器布局</h3>
    <div className="layout-toggle">{(['free','flex','grid'] as const).map(mode=>
      <button key={mode} disabled={bp!=='desktop'} className={node.container===mode?'active':''} onClick={()=>changeLayout(mode)}>{mode==='free'?'自由':mode==='flex'?'Flex':'Grid'}</button>)}</div>
    {bp!=='desktop' && <p className="property-hint">布局模式由桌面端设置，间距与方向可以单独调整。</p>}
    {flex && <>
      <label className="property-select"><span>方向</span>
        <select aria-label="Flex 方向" value={String(style.flexDirection??'column')} onChange={e=>change({flexDirection:e.target.value})}><option value="column">纵向 ↓</option><option value="row">横向 →</option></select>
      </label>
      <div className="position-matrix">
        <div>{Array.from({length:9},(_,i)=>{
          const x=i%3,y=Math.floor(i/3);
          const justifyContent=positions[horizontal?x:y],alignItems=positions[horizontal?y:x];
          const label=['上','中','下'][y]+['左','中','右'][x];
          return <button key={i} title={label} aria-label={'容器对齐 '+label} aria-pressed={distribution===justifyContent && cross===alignItems} onClick={()=>change({justifyContent,alignItems})}><i/></button>;
        })}</div>
        <aside>
          <button aria-pressed={distribution==='space-between'} onClick={()=>change({justifyContent:'space-between'})}>两端分布</button>
          <button aria-pressed={style.flexWrap==='wrap'} onClick={()=>change({flexWrap:style.flexWrap==='wrap'?'nowrap':'wrap'})}>自动换行</button>
        </aside>
      </div>
    </>}
    {node.container==='grid' && <>
      <div className="shadow-row"><span>列数</span>{[1,2,3,4].map(n=>
        <button key={n} aria-label={n+' 列'} aria-pressed={String(style.gridTemplateColumns).startsWith('repeat('+n+',')} onClick={()=>change({gridTemplateColumns:'repeat('+n+',minmax(0,1fr))',gridTemplateRows:'none'})}>{n}</button>)}</div>
      <label className="property-field"><span>列定义</span><input aria-label="列定义" value={String(style.gridTemplateColumns || '1fr 1fr')} onChange={e=>change({gridTemplateColumns:e.target.value})}/></label>
    </>}
    {node.container!=='free' && <><Gauge label="间距" max={90} value={gap} onChange={gap=>change({gap})}/>
      <label className="property-field"><span>间距</span><input aria-label="间距" value={style.gap??0} onChange={e=>change({gap:Number.isFinite(+e.target.value)?+e.target.value:e.target.value})}/></label>
      <label className="property-select"><span>主轴对齐</span><select aria-label="主轴对齐" value={distribution} onChange={e=>change({justifyContent:e.target.value})}><option value="flex-start">起点</option><option value="center">居中</option><option value="space-between">两端</option><option value="flex-end">终点</option></select></label></>}
  </section>;
}

import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { finishes } from '../../core/registry/catalog/presets';
import { useStudio } from '../../app/store';
import type { DesignNode, NodeStyle } from '../../core/schema/project';
import { effectiveStyle } from '../../core/renderer/ProjectRenderer';
import { writeStyle } from './geometry';

type Change = (patch:NodeStyle)=>void;
const colors=['#ffffff','#e9e9e3','#c9e7a3','#f9c987','#ed775f','#b8aff5','#3565df','#23312b','#15161a'];
const shadows=['none','0 2px 6px rgba(20,26,35,.12)','0 8px 20px rgba(20,26,35,.16)','0 18px 44px rgba(20,26,35,.26)'];
const gradients=['linear-gradient(125deg,#e5efb1,#87c5aa)','linear-gradient(135deg,#fae0bc,#e87968)','linear-gradient(120deg,#302958,#869eff)'];
export function Gauge({label,value,min=0,max,unit='px',onChange}:{label:string;value:number;min?:number;max:number;unit?:string;onChange:(n:number)=>void}) {
  return <label className="gauge"><span>{label}</span><input aria-label={label+'滑块'} type="range" min={min} max={Math.max(value,max)} value={value}
    onPointerDown={()=>useStudio.getState().startGesture()} onPointerUp={()=>useStudio.getState().endGesture()} onBlur={()=>useStudio.getState().endGesture()}
    onChange={e=>onChange(+e.target.value)}/><output>{value}{unit}</output></label>;
}
function hex(value:string) {
  if(/^#[\da-f]{6}$/i.test(value)) return value;
  const rgb = value.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  return rgb?'#'+rgb.slice(1,4).map(n=>Number(n).toString(16).padStart(2,'0')).join(''):'#242621';
}
function Paint({label,value,onChange}:{label:string;value:string;onChange:(v:string)=>void}) {
  return <label className="color-field"><span>{label}</span><input type="color" aria-label={label==='填充'?'填充颜色':label+'选择'} value={hex(value)} onChange={e=>onChange(e.target.value)}/>
    <input aria-label={label+'值'} value={value} onChange={e=>onChange(e.target.value)}/></label>;
}
export function PaintControls({style,change}:{style:NodeStyle;change:Change}) {
  const background=String(style.background ?? style.backgroundColor ?? 'transparent');
  const border=String(style.border ?? 'none');
  const weight=parseInt(border,10)||0;
  const line=border.match(/solid|dashed|dotted/)?.[0] || 'solid';
  const stroke=border.match(/#[\da-f]+|rgba?\([^)]+\)/i)?.[0] || '#343831';
  const outline = (w:number,l:string,c:string)=>change({border:w ? w+'px '+l+' '+c : 'none'});
  return <>
    <Paint label="填充" value={background} onChange={background=>change({background})}/>
    <div className="paint-palette">{['transparent',...colors].map(c=><button key={c} title={c==='transparent'?'无填充':c} aria-label={'填充 '+c} aria-pressed={c===background} style={{backgroundColor:c}} onClick={()=>change({background:c})}/>)}</div>
    <div className="gradient-palette">{gradients.map((g,i)=><button key={g} aria-label={['青柠渐变','珊瑚渐变','蓝紫渐变'][i]} style={{background:g}} onClick={()=>change({background:g})}/>)}</div>
    <Paint label="文字颜色" value={String(style.color ?? '#242621')} onChange={color=>change({color})}/>
    <Gauge label="圆角" value={parseInt(String(style.borderRadius))||0} max={100} onChange={borderRadius=>change({borderRadius})}/>
    <Gauge label="不透明度" value={Math.round(100*Number(style.opacity ?? 1))||0} max={100} unit="%" onChange={n=>change({opacity:n/100})}/>
    <div className="stroke-row"><span>描边</span>
      <input type="color" aria-label="描边颜色" value={hex(stroke)} onChange={e=>outline(weight||1,line,e.target.value)}/>
      <select aria-label="描边样式" value={weight ? line : 'none'} onChange={e=>outline(e.target.value==='none'?0:weight||1,e.target.value,stroke)}>
        <option value="none">无</option><option value="solid">实线</option><option value="dashed">虚线</option><option value="dotted">点线</option>
      </select>
    </div>
    <Gauge label="线宽" max={20} value={weight} onChange={v=>outline(v,line,stroke)}/>
    <div className="shadow-row"><span>阴影</span>{shadows.map((s,i)=><button key={s} aria-pressed={(style.boxShadow ?? 'none')===s} onClick={()=>change({boxShadow:s})}>{['无','轻','中','深'][i]}</button>)}</div>
    <details className="css-fields"><summary>精确参数</summary>
      {([['opacity','透明度'],['border','边框'],['boxShadow','阴影']] as const).map(([key,label])=>
        <label className="property-field" key={key}><span>{label}</span><input aria-label={label} value={style[key] ?? (key==='opacity' ? 1 : 'none')} onChange={e=>change({[key]:e.target.value})}/></label>)}
    </details>
  </>;
}

export function Appearance({node}:{node:DesignNode}) {
  const [group,setGroup]=useState(finishes[0].category);
  const {hoverId,showHover,breakpoint,commit}=useStudio();
  const hovering=hoverId===node.id;
  const style=effectiveStyle(node,breakpoint);
  function change(patch:NodeStyle) {
    commit(p=>{
      const draft=p.nodes[node.id];
      if (hovering) draft.hover={...draft.hover,...patch};
      else writeStyle(draft,breakpoint,patch);
    });
  }
  return <section className="property-section appearance">
    <div className="property-section-title"><h3>外观</h3><div className="style-states">
      <button aria-pressed={!hovering} onClick={()=>showHover(null)}>常态</button>
      <button aria-pressed={hovering} onClick={()=>showHover(node.id)}>悬停{node.hover?' •':''}</button>
    </div></div>
    {hovering && <><div className="hover-info">画布正在显示悬停效果<button onClick={()=>commit(p=>{delete p.nodes[node.id].hover;delete p.nodes[node.id].hoverDuration})}><RotateCcw size={12}/>重置</button></div>
      <Gauge label="过渡" max={1200} unit="ms" value={node.hoverDuration ?? 200} onChange={v=>commit(p=>{p.nodes[node.id].hoverDuration=v})}/></>}
    <details className="quick-finishes">
      <summary>样式库 · {finishes.length} 款</summary>
      <select value={group} aria-label="样式分组" onChange={e=>setGroup(e.target.value)}>
        {[...new Set(finishes.map(p=>p.category))].map(g=><option key={g}>{g}</option>)}
      </select>
      <div>{finishes.filter(p=>p.category===group).map(p=>
        <button key={p.id} title={p.name} aria-label={'应用样式 '+p.name} onClick={()=>commit(project=>{
          const target=project.nodes[node.id];
          if(hovering)target.hover={...p.style};
          else {
            writeStyle(target,breakpoint,p.style);
            if(breakpoint==='desktop' && p.hover){
              target.hover={...p.hover};target.hoverDuration=p.hoverDuration;
            }
          }
        })}><span style={p.style}>Aa</span><small>{p.name}</small></button>
      )}</div>
    </details>
    <PaintControls style={hovering?{...style,...node.hover}:style} change={change}/>
  </section>;
}

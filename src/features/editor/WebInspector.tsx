import { createNode, createProject } from '../../core/registry/materials';
import { collectMaterial } from '../../core/registry/library';
import type { Notify } from '../../components/ui';
import { ArrowLeft, MousePointer2, RotateCcw } from 'lucide-react';
import { useStudio, type WebSelection } from '../../app/store';
import type { DesignNode, NodeStyle } from '../../core/schema/project';
import { Gauge, PaintControls } from './Appearance';

export function parseWebPatches(raw:string): Record<string,NodeStyle> {
  const result:Record<string,NodeStyle> = Object.create(null);
  try {
    const object = JSON.parse(raw);
    for (const [k,v] of Object.entries(object)) {
      if (!/^el-\d+$/.test(k) || typeof v!=='object' || !v) continue;
      result[k] = Object.fromEntries(Object.entries(v).filter(([,val])=>typeof val==='string'||typeof val==='number'));
    }
  } catch { /* Ignore invalid imported overrides. */ }
  return result;
}

export function WebInspector({node,inside,notify}:{notify:Notify;node:DesignNode;inside:WebSelection}) {
  const {commit,setInside} = useStudio();
  const key=inside.key;
  const patches = parseWebPatches(String(node.props.patches ?? '{}'));
  const patch = key?patches[key]:undefined;
  const copy = inside.copy;
  function variables(n:DesignNode):Record<string,string> {
    try { return JSON.parse(String(n.props.variables ?? '{}')) ?? {}; } catch { return {}; }
  }
  const text=copy ? variables(node)[copy] : patch?.text;
  function change(values:NodeStyle|null) {
    if (!key) return;
    commit(p=>{
      const n=p.nodes[node.id];
      const next=parseWebPatches(String(n.props.patches ?? '{}'));
      if(copy && (values===null || values.text!==undefined)){
        const vars=variables(n);
        const current=vars[copy] ?? inside.text ?? '';
        if (values) {
          next[key]={...next[key], original:next[key]?.original ?? current};
          vars[copy]=String(values.text);
        } else vars[copy]=String(next[key]?.original ?? current);
        n.props.variables=JSON.stringify(vars);
      }
      if(values && !(copy && values.text!==undefined)) next[key]={...next[key],...values};
      if (!values) delete next[key];
      n.props.patches=JSON.stringify(next);
    });
  }
  const base=inside.styles ?? {};
  const styles={...base,...patch};
  const isButton=inside.tag==='BUTTON'||inside.tag==='A';
  const label=String(text ?? inside.text ?? '').trim();
  async function extract() {
    if(!label)return;
    const layer=createNode(isButton?'button':'text',0,0);
    layer.name=label.slice(0,38);
    layer.props={text:label};
    const design=createProject(layer.name);
    const properties=['background','color','opacity','border','borderRadius','boxShadow','fontWeight','fontSize','letterSpacing','lineHeight','fontFamily','textAlign'];
    if(!isButton)properties.push('padding');
    // Keep only presentation values. No scripts, navigation, handlers or remote URLs.
    for(const key of properties) {
      const value=styles[key];
      if(value==null || String(value).length>400 || /url\s*\(|image-set|[{};]/i.test(String(value)))continue;
      if(key==='background' && !CSS.supports('color',String(value)) && !/^linear-gradient\([-#a-zA-Z0-9 .,()%]+\)$/.test(String(value)))continue;
      if(typeof value==='string' && /^-?[0-9.]+px$/.test(value) && key!=='lineHeight') layer.style[key]=parseFloat(value);
      else layer.style[key]=value;
    }
    layer.style.width=Math.max(1,Math.ceil(Number(patch?.width ?? inside.width)||140));
    layer.style.height=Math.max(1,Math.ceil(Number(patch?.height ?? inside.height)||42));
    if(/^https:\/\/ownai\.icu\/prompts\/\d+$/.test(String(node.props.sourceUrl))) layer.props.sourceUrl=node.props.sourceUrl;
    design.nodes[layer.id]=layer;
    const item=collectMaterial(design,layer.id,'component');
    item.description=isButton?'提取的原生按钮 · 可配置点击行为':'提取的原生文字 · 可直接编辑';
    try { await useStudio.getState().importMaterial(item);notify('已提取到我的素材 · '+layer.name); }
    catch(error){notify('提取失败 '+String(error));}
  }
  const fields=[['x','水平偏移',0],['y','垂直偏移',0],['width','元素宽度',inside.width],['height','元素高度',inside.height]] as const;
  return <aside className="inspector">
    <div className="panel-heading">内部元素<span>{inside.tag}</span></div>
    <div className="inspector-scroll" key={key}>
      <section className="property-section">
        <button className="secondary-button full-width" onClick={()=>setInside(null)}><ArrowLeft size={14}/>返回整体设计</button>
        <p className="property-hint">单击选择元素，按住 Alt 单击选择父层。拖动蓝框移动，拖动右下角调整尺寸。预览时恢复网页交互。</p>
      </section>
      {!key ? <div className="inspector-empty"><MousePointer2/><p>在网页中选取要修改的元素</p></div> : <>
        <section className="property-section">
          <div className="property-section-title"><h3>位置与尺寸</h3><button className="reset-web" onClick={()=>change(null)} disabled={!patch}><RotateCcw size={13}/>还原元素</button></div>
          <div className="property-grid">{fields.map(([k,label,initial])=>
            <label className="property-field" key={k}><span>{label}</span><input type="number" aria-label={label} value={patch?.[k] ?? initial ?? 0} onChange={e=>change({[k]:+e.target.value})}/></label>
          )}</div>
          {inside.text!==undefined && <><h3>文字</h3><textarea aria-label="元素文字" value={String(text ?? inside.text)} rows={2} onChange={e=>change({text:e.target.value})}/></>}
          {label && <button className="secondary-button full-width" onClick={extract}>提取为原生{isButton?'按钮':'文字'}并入库</button>}
          <Gauge label="字号" min={6} max={120} value={parseInt(String(styles.fontSize))||16} onChange={fontSize=>change({fontSize})}/>
          <Gauge label="内边距" value={parseInt(String(styles.padding))||0} max={80} onChange={padding=>change({padding})}/>
        </section>
        <section className="property-section"><h3>元素外观</h3><PaintControls style={styles} change={change}/></section>
      </>}
    </div>
  </aside>;
}

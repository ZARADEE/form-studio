import { LayoutPanel } from './LayoutPanel';
import { Appearance, Gauge } from './Appearance';
import { movable, writeStyle } from './geometry';
import { WebInspector } from './WebInspector';
import { AlignCenter, AlignLeft, AlignRight, ArrowDown, ArrowUp, Copy, LockKeyhole, Trash2, UnlockKeyhole, Upload } from 'lucide-react';
import { useRef } from 'react';
import { useStudio } from '../../app/store';
import { IconButton, type Notify } from '../../components/ui';
import { effectiveStyle } from '../../core/renderer/ProjectRenderer';
import { parentOf, type DesignNode } from '../../core/schema/project';

function Field({ label, value, onChange, type = 'text', min, max, step }: { label: string; value: string | number; onChange: (value: string) => void; type?: string; min?: number; max?: number; step?: number }) {
  const scrubbable = value!=='' && Number.isFinite(+value);
  const drag = useRef<{x:number;initial:number;last:number}|null>(null);
  return <label className="property-field"><span className={scrubbable?'scrub-value':''} title={scrubbable?'左右拖动调整，按 Shift 加速':''}
    onPointerDown={e=>{
      if(!scrubbable || e.button!==0)return;
      e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
      drag.current={x:e.clientX,initial:+value,last:+value};useStudio.getState().startGesture();
    }} onPointerMove={e=>{
      const d=drag.current;if(!d)return;
      let n=d.initial+Math.round(e.clientX-d.x)*(step??1)*(e.shiftKey?5:1);
      n=Number(Math.max(min??-10000,Math.min(max??10000,n)).toFixed(2));
      if(d.last!==n) { d.last=n;onChange(String(n)); }
    }} onLostPointerCapture={()=>{drag.current=null;useStudio.getState().endGesture();}}
  >{label}</span><input type={type} aria-label={label} value={value} min={min} max={max} step={step} onChange={e => onChange(e.target.value)} /></label>;
}

function sourceFields(raw: string): Record<string,string> {
  try {
    const values = JSON.parse(raw);
    return Object.fromEntries(Object.entries(values).filter(([k, v]) => /^(--[\w-]+|copy-\d+)$/.test(k) && typeof v === 'string').slice(0,48)) as Record<string,string>;
  } catch { return {}; }
}
export function Inspector({ canvasDoc, notify }: { canvasDoc: Document | null; notify: Notify }) {
  const { workshop, extraIds, inside, project, selectedId, updateNode, commit, breakpoint, duplicateNode, removeNode, moveNode, saveMaterial } = useStudio();
  const upload = useRef<HTMLInputElement>(null);
  const node = project?.nodes[selectedId ?? ''];
  if (!node || !project) return <aside className="inspector"><div className="panel-heading">设计属性<span>DESIGN</span></div><div className="inspector-empty"><div>↖</div><strong>选择一个组件</strong><p>在画布或图层中选择组件，<br />在这里调整它的设计。</p><small>拖入素材，让想法开始成形。</small></div><div className="inspector-shortcuts"><span>撤销 <kbd>Ctrl Z</kbd></span><span>重做 <kbd>Ctrl Shift Z</kbd></span><span>删除 <kbd>Delete</kbd></span></div></aside>;
  const parent = parentOf(project, node.id);
  if(extraIds.length) return <aside className="inspector"><div className="panel-heading">已选择 {extraIds.length+1} 个图层</div><section className="property-section"><p className="property-hint">在画布上方点击「组合图层」或按 Ctrl G。组合后可整体拖动、继续编辑子图层，或保存为可复用组件。</p></section></aside>;
  if (inside?.nodeId===node.id) return <WebInspector notify={notify} node={node} inside={inside}/>;
  const style = effectiveStyle(node, breakpoint);
  const styleValue = (key: string, fallback: string | number = '') => style[key] ?? fallback;
  const setStyle = (key: string, value: string) => {
    const parsed = value.trim() !== '' && Number.isFinite(Number(value)) ? Number(value) : value;
    if ((key==='width'||key==='height') && typeof parsed==='number') {
      const size = Math.max(1,parsed);
      const min = key==='width' ? 'minWidth' : 'minHeight';
      const patch:DesignNode['style'] = {[key]:size};
      if (Number(style[min])>size) patch[min]=0;
      if (style.flex!=null) patch.flex='none';
      commit(p=>writeStyle(p.nodes[node.id],breakpoint,patch)); return;
    }
    if (breakpoint === 'desktop') updateNode(node.id, { style: { ...node.style, [key]: parsed } });
    else updateNode(node.id, { responsive: { ...node.responsive, [breakpoint]: { ...node.responsive[breakpoint], [key]: parsed } } });
  };
  const setProps = (key: string, value: string | number) => updateNode(node.id, { props: { ...node.props, [key]: value } });
  const setPosition = (key: 'x' | 'y', value: string) => {
    if (!Number.isFinite(Number(value))) return;
    if (breakpoint === 'desktop') commit(p=>{
      const n=p.nodes[node.id];n.placement[key]=Number(value);
      delete n.style[key==='x'?'left':'top'];delete n.style.inset;
    });
    else setStyle(key === 'x' ? 'left' : 'top', value);
  };
  return <aside className="inspector"><div className="panel-heading">设计属性<span>{node.component.type.toUpperCase()}</span></div><div className="inspector-scroll" key={node.id}>
    <section className="property-section"><div className="property-section-title"><input className="node-name" aria-label="组件名称" value={node.name} onChange={e => updateNode(node.id, { name: e.target.value })} /><IconButton icon={node.locked ? LockKeyhole : UnlockKeyhole} label={node.locked ? '解锁组件' : '锁定组件'} onClick={() => updateNode(node.id, { locked: !node.locked })} /></div><div className="scope-label"><span className="status-dot" />{breakpoint === 'desktop' ? '基础样式 · 所有断点' : `${project.breakpoints.find(b => b.id === breakpoint)?.name}断点 · 独立样式`}</div></section>
    {node.component.type === 'source' && <section className="property-section"><button className="primary-button edit-web" disabled={node.locked} onClick={()=>useStudio.getState().setInside({nodeId:node.id})}>选取网页内部元素</button><p className="property-hint">可修改网页中的标题、按钮、图片和容器。画布动画作为整体调整。</p></section>}
    <section className="property-section"><h3>位置与尺寸</h3>
      {movable(parent,node,breakpoint) && <div className="property-grid"><Field label="X" value={style.left ?? node.placement.x} type="number" onChange={v => setPosition('x', v)} /><Field label="Y" value={style.top ?? node.placement.y} type="number" onChange={v => setPosition('y', v)} /></div>}
      <div className="property-grid"><Field label="宽度" value={styleValue('width', 'auto')} onChange={v => setStyle('width', v)} /><Field label="高度" value={styleValue('height', 'auto')} onChange={v => setStyle('height', v)} /></div>
      <div className="property-grid"><Field label="圆角" value={styleValue('borderRadius', 0)} onChange={v => setStyle('borderRadius', v)} /><Field label="内边距" min={0} value={styleValue('padding', 0)} onChange={v => setStyle('padding', v)} /></div>
      {node.component.type==='container' && <Gauge label="内边距" value={parseInt(String(style.padding))||0} max={100} onChange={n=>setStyle('padding',String(n))}/>}
      {node.component.type==='container' && <label className="clip-toggle"><input type="checkbox" aria-label="裁剪超出边界的内容" checked={style.overflow==='hidden'} onChange={e=>setStyle('overflow',e.target.checked?'hidden':'visible')}/>裁剪超出边界的内容</label>}
    </section>
    {node.component.type==='container' && <LayoutPanel node={node} doc={canvasDoc}/>} 
    {node.component.type === 'input' && <section className="property-section">
      <h3>输入控件</h3>
      <label className="property-select">类型<select aria-label="控件类型" value={String(node.props.fieldType || 'text')} onChange={e=>setProps('fieldType',e.target.value)}>
        {Object.entries({text:'单行文字',search:'搜索',email:'邮箱',number:'数字',date:'日期',textarea:'多行文字',select:'下拉菜单',checkbox:'复选框',range:'滑块',switch:'开关'}).map(([type,label])=><option value={type} key={type}>{label}</option>)}
      </select></label>
      {node.props.fieldType==='select' && <label>选项（每行一个）<textarea aria-label="下拉选项" rows={4} value={String(node.props.options ?? '')} onChange={e=>setProps('options',e.target.value)}/></label>}
      {(node.props.fieldType==='checkbox'||node.props.fieldType==='switch') && <label className="clip-toggle"><input type="checkbox" checked={!!node.props.checked} onChange={e=>setProps('checked',Number(e.target.checked))}/>默认勾选</label>}
      <p className="property-hint">预览时可操作。输入内容仅在当前页面保留。</p>
    </section>}
    {['text','button','input'].includes(node.component.type) && <section className="property-section"><h3>{node.component.type==='input'?'提示或标签':'文字'}</h3><textarea aria-label="文字内容" value={String(node.props.text ?? '')} rows={3} onChange={e => setProps('text', e.target.value)} /><div className="property-grid"><Field label="字号" value={styleValue('fontSize', 16)} onChange={v => setStyle('fontSize', v)} /><Field label="字重" value={styleValue('fontWeight', 400)} onChange={v => setStyle('fontWeight', v)} /></div><Gauge label="字号" min={6} max={120} value={parseInt(String(style.fontSize))||16} onChange={v=>setStyle('fontSize',String(v))}/>
      <div className="property-grid"><Field label="行高" step={0.05} min={0.1} value={styleValue('lineHeight',1.35)} onChange={v=>setStyle('lineHeight',v)}/><Field label="字距" step={0.25} value={styleValue('letterSpacing',0)} onChange={v=>setStyle('letterSpacing',v)}/></div>
      <label className="property-select"><span>字体</span><select aria-label="字体" value={String(style.fontFamily ?? '')} onChange={e=>setStyle('fontFamily',e.target.value)}><option value="">默认</option><option value="Georgia,serif">衬线</option><option value="monospace">等宽</option><option value="SimSun,serif">宋体</option><option value="Microsoft YaHei,sans-serif">微软雅黑</option></select></label><div className="alignment-buttons"><IconButton icon={AlignLeft} label="文字左对齐" active={style.textAlign === 'left'} onClick={() => setStyle('textAlign', 'left')} /><IconButton icon={AlignCenter} label="文字居中" active={style.textAlign === 'center'} onClick={() => setStyle('textAlign', 'center')} /><IconButton icon={AlignRight} label="文字右对齐" active={style.textAlign === 'right'} onClick={() => setStyle('textAlign', 'right')} /></div></section>}
    <Appearance node={node}/>
    {node.component.type === 'image' && <section className="property-section"><h3>图片</h3><label className="property-select"><span>适应方式</span><select aria-label="图片适应方式" value={String(styleValue('objectFit','cover'))} onChange={e=>setStyle('objectFit',e.target.value)}><option value="cover">裁切填充</option><option value="contain">完整显示</option><option value="fill">拉伸</option></select></label><Field label="替代文字" value={String(node.props.alt ?? '')} onChange={v => setProps('alt', v)} /><button className="secondary-button full-width" onClick={() => upload.current?.click()}><Upload size={14} />上传本地图片</button><input ref={upload} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={event => {
      const file = event.target.files?.[0]; if (!file) return;
      if (file.size > 10 * 1024 * 1024) { notify('请选择小于 10 MB 的图片'); return; }
      const reader = new FileReader(); reader.onload = () => setProps('src', String(reader.result)); reader.onerror = () => notify('图片读取失败'); reader.readAsDataURL(file);
    }} /></section>}
    {node.component.type === 'source' && <section className="property-section"><h3>高级素材参数</h3><p className="property-hint">在预览中操作内部交互，导出时捕获当前画面。时间轴控制原生组件。</p>{(() => {
      const vars = sourceFields(String(node.props.variables));
      const fields = node.props.sourceUrl === 'https://ownai.icu/prompts/2132502622399676418' ? ['--bg','--fg','--mute'] : Object.keys(vars);
      return fields.map(key => {
      return <Field key={key} label={key.startsWith("copy-") ? "文案 " + key.slice(5) : `主题 ${key}`} value={vars[key] ?? ''} onChange={value => setProps('variables', JSON.stringify({ ...vars, [key]: value }))} />; });
    })()}{/^https:\/\/ownai\.icu\/prompts\/\d+$/.test(String(node.props.sourceUrl)) && <a className="reference-link" href={String(node.props.sourceUrl)} target="_blank" rel="noreferrer">参考来源 ↗</a>}</section>}
    {node.component.type === 'button' && <section className="property-section"><h3>点击行为</h3><label className="property-select"><span>跳转页面</span><select aria-label="跳转页面" value={String(node.props.pageId ?? '')} onChange={e => setProps('pageId', e.target.value)}><option value="">无页面跳转</option>{project.pages.map(page => <option value={page.id} key={page.id}>{page.name}</option>)}</select></label>{!node.props.pageId && <Field label="外部链接" value={String(node.props.href ?? '')} onChange={v => setProps('href', v)} />}</section>}
    {node.component.type === 'shader' && <section className="property-section"><h3>光场参数</h3><label className="color-field"><span>光场颜色</span><input aria-label="光场颜色" type="color" value={String(node.props.color)} onChange={e => setProps('color', e.target.value)} /></label><Field label="速度" type="number" min={0} max={5} step={0.1} value={Number(node.props.speed ?? 1)} onChange={v => setProps('speed', Number(v))} /><Field label="强度" type="number" min={0} max={3} step={0.1} value={Number(node.props.intensity ?? 1)} onChange={v => setProps('intensity', Number(v))} /><p className="property-hint">光场与底部预览时钟同步，可定位到指定时间导出。</p></section>}
    {node.component.type !== 'container' && <section className="property-section"><div className="property-section-title"><h3>浮动动画</h3><input type="checkbox" aria-label="启用浮动动画" checked={node.motion.enabled} onChange={e => updateNode(node.id, { motion: { ...node.motion, enabled: e.target.checked } })} /></div>{node.motion.enabled && <div className="property-grid"><Field label="时长（秒）" type="number" min={0.1} max={30} step={0.1} value={node.motion.duration} onChange={v => { const duration = Number(v); if (duration >= 0.1 && duration <= 30) updateNode(node.id, { motion: { ...node.motion, duration } }); }} /><Field label="幅度" type="number" min={0} max={300} value={node.motion.distance} onChange={v => updateNode(node.id, { motion: { ...node.motion, distance: Math.min(300, Math.max(0, Number(v))) } })} /><Field label="延迟（秒）" type="number" min={0} step={0.1} max={30} value={node.motion.delay} onChange={v=>updateNode(node.id,{motion:{...node.motion,delay:Math.min(30,Math.max(0,Number(v)))}})}/></div>}</section>}
    {!workshop && <section className="property-section"><h3>保存到素材库</h3><div className="save-material-actions">{(['component', 'layout', 'preset'] as const).filter(kind => kind !== 'layout' || node.component.type === 'container' || node.component.type === 'source').map(kind => <button className="secondary-button" key={kind} onClick={() => { void saveMaterial(kind).then(() => notify('已保存到素材库，可跨项目复用'), error => notify(String(error))); }}>{kind === 'component' ? '组件' : kind === 'layout' ? '布局' : '样式'}</button>)}</div></section>}
    {parent && (!workshop || parent.id!==project.pages[0].rootNodeId) && <section className="property-section"><h3>图层</h3><div className="node-actions"><IconButton icon={ArrowUp} label="向前排序" onClick={() => moveNode(node.id, parent.id, Math.max(0, parent.children.indexOf(node.id) - 1))} /><IconButton icon={ArrowDown} label="向后排序" onClick={() => moveNode(node.id, parent.id, parent.children.indexOf(node.id) + 1)} /><IconButton icon={Copy} label="复制组件" onClick={() => duplicateNode(node.id)} /><IconButton icon={Trash2} label="删除组件" onClick={() => removeNode(node.id)} /></div></section>}
  </div></aside>;
}

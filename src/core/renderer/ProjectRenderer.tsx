import { lazy, Suspense, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import type { DesignNode, ProjectDocument } from '../schema/project';
import { fieldTypes } from '../schema/project';

const ShaderView = lazy(() => import('../effects/ShaderView').then(module => ({ default: module.ShaderView })));
const SourceView = lazy(() => import('../effects/SourceView').then(module => ({ default: module.SourceView })));

type Props = {
  project: ProjectDocument; pageId: string; width: number; time: number;
  hoverId?:string|null; inspectingId?:string;
  editing?: boolean; staticPreview?: boolean; selectedId?: string | null; extraIds?:string[]; onSelect?: (id: string,shift:boolean) => void;
  onNavigate?: (pageId: string) => void;
};

export function breakpointFor(project: ProjectDocument, width: number) {
  return [...project.breakpoints].sort((a, b) => a.width - b.width).find(bp => width <= bp.width)?.id ?? 'desktop';
}

export function effectiveStyle(node: DesignNode, breakpoint: string) {
  return { ...node.style, ...(breakpoint === 'desktop' ? {} : node.responsive[breakpoint] ?? {}) };
}

function safeHref(value: string) {
  return /^(https?:\/\/|mailto:|tel:|#|\/)/i.test(value) ? value : undefined;
}

function Motion({ node, time, children }: { node: DesignNode; time: number; children: React.ReactNode }) {
  const element = useRef<HTMLDivElement>(null);
  const animation = useRef<Animation | null>(null);
  useLayoutEffect(() => {
    if (!node.motion.enabled || !element.current) return;
    const { distance, duration, delay } = node.motion;
    const instance = element.current.animate([
      { transform: 'translateY(0px)', opacity: 1 },
      { transform: `translateY(-${distance}px)`, opacity: 0.65 },
      { transform: 'translateY(0px)', opacity: 1 },
    ], { duration: duration * 1000, delay: delay * 1000, iterations: Infinity, fill: 'both', easing: 'ease-in-out' });
    instance.pause(); animation.current = instance;
    return () => { instance.cancel(); animation.current = null; };
  }, [node.motion.enabled, node.motion.duration, node.motion.delay, node.motion.distance]);
  useLayoutEffect(() => { if (animation.current) animation.current.currentTime = time * 1000; }, [time, node.motion]);
  return <div className="node-motion" ref={element}>{children}</div>;
}

export function ProjectRenderer(props: Props) {
  const { project, pageId, width } = props;
  const page = project.pages.find(p => p.id === pageId) ?? project.pages[0];
  const bp = breakpointFor(project, width);
  const rootStyle = effectiveStyle(project.nodes[page.rootNodeId], bp);
  return <div className={`design-page ${props.editing ? 'is-editing' : ''}`} data-page-id={page.id}
    style={{ width, minHeight: Number(rootStyle.height) || 820, background: project.tokens.background }}>
    <RenderNode {...props} id={page.rootNodeId} root breakpoint={bp} />
  </div>;
}

function FieldControl({node, passive}: {node:DesignNode; passive:boolean}) {
  const type = fieldTypes.find(t=>t===node.props.fieldType) ?? 'text';
  const text = String(node.props.text ?? '');
  const common = { 'aria-label': node.name, tabIndex: passive ? -1 : 0, className:'form-control', autoComplete:'off' };
  if (type==='textarea') return <textarea {...common} placeholder={text}/>;
  if (type==='select') return <select {...common} defaultValue="">
    <option value="" disabled>{text || '请选择'}</option>
    {String(node.props.options ?? '').split('\n').map(s=>s.trim()).filter(Boolean).map((s,i)=><option key={i}>{s}</option>)}
  </select>;
  if (type==='checkbox'||type==='switch') return <label className="form-check"><input {...common} type="checkbox" role={type==='switch'?'switch':undefined} defaultChecked={!!node.props.checked}/>{text}</label>;
  return <input {...common} type={type} placeholder={text}/>;
}

function RenderNode(props: Props & { id: string; root?: boolean; parent?: DesignNode; breakpoint: string }) {
  const { project, id, root, parent, breakpoint, time, editing, selectedId, onSelect, onNavigate } = props;
  const node = project.nodes[id];
  const [over,setOver] = useState(false);
  if (!node || node.hidden) return null;
  const isFree = parent?.container === 'free' || effectiveStyle(node,breakpoint).position==='absolute';
  const style = effectiveStyle(node, breakpoint);
  const layout: CSSProperties = node.container === 'grid' ? { display: 'grid', gridTemplateColumns: '1fr 1fr' }
    : node.container === 'flex' ? { display: 'flex', flexDirection: 'column' } : {};
  const mergedStyle = {
    position: isFree ? 'absolute' : 'relative', boxSizing: 'border-box', flexShrink: 0,
    ...(isFree ? { left: node.placement.x, top: node.placement.y } : {}),
    ...layout, ...style,
    ...(node.hover && !editing && !props.staticPreview ? {transition: ['background-color','color','border-color','border-radius','box-shadow','opacity'].map(k=>k+' '+(node.hoverDuration ?? 200)+'ms ease').join(',')} : {}),
    ...(node.hover && (editing ? props.hoverId===node.id : over && !props.staticPreview) ? node.hover : {}),
    ...(root ? { width: '100%' } : {}),
  } as CSSProperties;
  const select = (event: MouseEvent) => {
    if (editing) { event.stopPropagation(); event.preventDefault(); onSelect?.(id,event.shiftKey); }
  };
  let content;
  if (node.component.type === 'container') content = node.children.map(child => <RenderNode {...props} key={child} id={child} root={false} parent={node} />);
  else {
    if (node.component.type === 'text') content = <div className="form-text">{String(node.props.text ?? '')}</div>;
    if (node.component.type === 'input') content = <FieldControl node={node} key={String(node.props.fieldType)+String(node.props.checked)} passive={!!(editing || props.staticPreview)}/>;
    if (node.component.type === 'image') content = <img className="form-image" src={String(node.props.src ?? '')} alt={String(node.props.alt ?? '')} draggable={false} style={{ objectFit: (style.objectFit as CSSProperties['objectFit']) ?? 'cover' }} />;
    if (node.component.type === 'button') content = <button className="form-button" type="button" tabIndex={editing ? -1 : 0} onClick={event => {
      if (editing) return;
      event.stopPropagation();
      if (node.props.pageId) onNavigate?.(String(node.props.pageId));
      else if (node.props.href) { const href = safeHref(String(node.props.href)); if (href) window.location.assign(href); }
    }}>{String(node.props.text ?? '按钮')}</button>;
    if (node.component.type === 'shader') content = props.staticPreview
      ? <div className="shader-static"><span>FLUID STUDY ↗</span></div>
      : <Suspense fallback={<div className="form-shader shader-loading" />}><ShaderView time={time} color={String(node.props.color ?? '#c8d6a2')} speed={Number(node.props.speed ?? 1)} intensity={Number(node.props.intensity ?? 1)} /></Suspense>;
    if (node.component.type === 'source') content = props.staticPreview
      ? node.props.poster ? <img className="form-image" style={{ objectFit: 'cover' }} src={String(node.props.poster)} alt={node.name} />
        : <div className="source-thumbnail"><span>HTML</span><strong>{node.name}</strong><small>点击预览交互</small></div>
      : <Suspense fallback={<div className="source-loading">正在准备高级素材…</div>}><SourceView inspecting={props.inspectingId===id} patches={String(node.props.patches ?? "{}")} html={String(node.props.html ?? '')} variables={String(node.props.variables ?? '{}')} name={node.name} time={time} editing={editing} /></Suspense>;
    content = <Motion node={node} time={time}>{content}</Motion>;
  }
  return <div data-node-id={id} data-node-type={node.component.type} data-container={node.container}
    className={`design-node ${editing && (selectedId === id || props.extraIds?.includes(id)) ? 'is-selected' : ''} ${node.locked ? 'is-locked' : ''}`}
    onMouseEnter={node.hover && !editing ? ()=>setOver(true):undefined} onMouseLeave={node.hover && !editing ? ()=>setOver(false):undefined}
    style={mergedStyle} onClick={select}>{content}</div>;
}


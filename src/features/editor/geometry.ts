import { parentOf, type DesignNode, type NodeStyle, type ProjectDocument } from '../../core/schema/project';
import { effectiveStyle } from '../../core/renderer/ProjectRenderer';

export function writeStyle(node:DesignNode, bp:string, patch:NodeStyle) {
  if (bp==='desktop') Object.assign(node.style,patch);
  else Object.assign(node.responsive[bp] ??= {},patch);
}

export function movable(parent:DesignNode | undefined, node:DesignNode, bp:string) {
  return !!parent && (parent.container==='free' || effectiveStyle(node,bp).position==='absolute');
}

export function place(node:DesignNode, bp:string, x:number, y:number) {
  if (bp==='desktop') {
    delete node.style.inset;
    node.placement = {x,y};
    delete node.style.left; delete node.style.top;
  } else writeStyle(node,bp,{left:x,top:y});
}

export function nudge(project:ProjectDocument, node:DesignNode,bp:string,dx:number,dy:number) {
  if(node.locked || !movable(parentOf(project,node.id),node,bp)) return;
  const style = effectiveStyle(node,bp);
  place(node,bp,(Number(style.left ?? node.placement.x)||0)+dx,(Number(style.top ?? node.placement.y)||0)+dy);
}

export function resize(node:DesignNode,bp:string,width:number,height:number) {
  const style = effectiveStyle(node,bp);
  const patch:NodeStyle = {width:Math.max(2,Math.round(width)),height:Math.max(2,Math.round(height))};
  if (style.flex != null) patch.flex='none';
  if (style.minHeight != null && Number(style.minHeight)>height) patch.minHeight=0;
  if (style.minWidth != null && Number(style.minWidth)>width) patch.minWidth=0;
  writeStyle(node,bp,patch);
}

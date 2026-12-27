import { parentOf, type DesignNode, type ProjectDocument } from '../schema/project';
import { createNode } from '../registry/materials';

export type Bounds = { x:number; y:number; width:number; height:number };
type Coordinates = Pick<Bounds, 'x'|'y'>;

function moveOrigin(node:DesignNode, before:Coordinates, after:DesignNode, sign:number) {
  for(const [bp, style] of Object.entries(node.responsive)) {
    const offset = after.responsive[bp] ?? {};
    if(typeof style.left==='number' || typeof offset.left==='number') style.left = Number(style.left ?? before.x)+sign*Number(offset.left ?? after.placement.x);
    if(typeof style.top==='number' || typeof offset.top==='number') style.top = Number(style.top ?? before.y)+sign*Number(offset.top ?? after.placement.y);
  }
  node.placement = { x:before.x + sign*after.placement.x, y:before.y + sign*after.placement.y };
  delete node.style.left; delete node.style.top;
}

export function groupLayers(p:ProjectDocument, bounds:Record<string,Bounds>) {
  const keys=Object.keys(bounds);
  const parent=parentOf(p,keys[0]);
  if(keys.length<2 || parent?.container!=='free') throw new Error('请选择同一自由容器下的多个图层');
  const ids=parent.children.filter(id=>Object.hasOwn(bounds,id));
  if(ids.length!==keys.length || ids.some(id=>p.nodes[id].locked || p.nodes[id].hidden)) throw new Error('请选择同一容器下可见、未锁定的图层');
  const boxes=Object.values(bounds);
  const x=Math.min(...boxes.map(b=>b.x)), y=Math.min(...boxes.map(b=>b.y));
  const width=Math.max(...boxes.map(b=>b.x+b.width))-x, height=Math.max(...boxes.map(b=>b.y+b.height))-y;
  const group=createNode('container',x,y);
  group.name='组合 · '+ids.length+' 层';
  group.container='free'; group.props.formGroup=true;
  group.style={ width,height,background:'transparent' };
  group.children=ids;
  for(const id of ids){
    const n=p.nodes[id], b=bounds[id];
    moveOrigin(n,b,group,-1);
    // Percentage sizes would otherwise resolve against the new smaller container.
    for(const k of ['width','height'] as const) if(String(n.style[k]).includes('%')) n.style[k]=b[k];
    if(n.style.inset !== undefined) delete n.style.inset;
  }
  p.nodes[group.id]=group;
  parent.children=parent.children.flatMap(id=>id===ids.at(-1)?[group.id]:Object.hasOwn(bounds,id)?[]:[id]);
  return group.id;
}

export function ungroupLayers(p:ProjectDocument,id:string) {
  const group=p.nodes[id],parent=parentOf(p,id);
  if(!group?.props.formGroup || group.locked || group.container!=='free' || parent?.container!=='free') return;
  for(const child of group.children) {
    const node=p.nodes[child]; moveOrigin(node,node.placement,group,1);
  }
  parent.children.splice(parent.children.indexOf(id),1,...group.children);
  delete p.nodes[id];
  return group.children[0];
}

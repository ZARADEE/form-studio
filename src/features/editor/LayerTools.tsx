import { AlignHorizontalJustifyStart, AlignHorizontalJustifyCenter, AlignHorizontalJustifyEnd, AlignVerticalJustifyStart, AlignVerticalJustifyCenter, AlignVerticalJustifyEnd, BringToFront, SendToBack, Copy, Trash2, CornerLeftUp, LockKeyhole, UnlockKeyhole, MousePointer2 } from 'lucide-react';
import { useStudio } from '../../app/store';
import { IconButton,type Notify } from '../../components/ui';
import { parentOf } from '../../core/schema/project';
import { isProtected } from '../../core/registry/workshop';
import { movable, place, resize, writeStyle } from './geometry';

const alignments = [
  [AlignHorizontalJustifyStart,'贴左',0,0],[AlignHorizontalJustifyCenter,'水平居中',0,.5],[AlignHorizontalJustifyEnd,'贴右',0,1],
  [AlignVerticalJustifyStart,'贴顶',1,0],[AlignVerticalJustifyCenter,'垂直居中',1,.5],[AlignVerticalJustifyEnd,'贴底',1,1]
] as const;

export function LayerTools({doc,notify}:{notify:Notify;doc:Document|null}) {
  const {project:p,extraIds,combine,separate,selectedId,breakpoint:bp,workshop,select,commit,updateNode,moveNode,duplicateNode,removeNode,inside,setInside} = useStudio();
  const node=p!.nodes[selectedId ?? ''];
  const parent=node && parentOf(p!,node.id);
  if (!node || !parent) return <div className="layer-tools hint"><MousePointer2 size={14}/>单击选择图层，拖动边框调整尺寸，双击文字直接修改</div>;
  if (extraIds.length) return <div className="layer-tools">
    <span>已选 {1+extraIds.length} 个图层</span><span className="tool-spacer"/>
    <button className="flow-switch" onClick={()=>select(node.id)}>取消多选</button>
    <button className="primary-button compact" onClick={()=>combine(doc)}>组合图层</button>
  </div>;
  const free = movable(parent,node,bp);
  const fixed = isProtected(p!,node.id,workshop);
  const insideActive = inside?.nodeId===node.id;
  const target=()=>doc?.querySelector<HTMLElement>('[data-node-id="'+node.id+'"]');
  function align(axis:number,ratio:number) {
    const el=target();
    const box=el?.parentElement;
    if (!box || !el) return;
    const x=axis===0 ? Math.round((box.clientWidth-el.offsetWidth)*ratio) : el.offsetLeft;
    const y=axis===1 ? Math.round((box.clientHeight-el.offsetHeight)*ratio) : el.offsetTop;
    commit(draft=>place(draft.nodes[node.id],bp,x,y));
  }
  function flow() {
    const el=target(); if(!el)return;
    const {offsetWidth:w,offsetHeight:h,offsetLeft:x,offsetTop:y}=el;
    commit(draft=>{
      const n = draft.nodes[node.id];
      if(free) {
        writeStyle(n,bp,{position:'relative',left:'auto',top:'auto',inset:'auto'});
      } else {
        resize(n,bp,w,h);
        writeStyle(n,bp,{position:'absolute',inset:'auto'});
        place(n,bp,x,y);
      }
    });
  }
  return <div className="layer-tools">
    {!fixed && <IconButton icon={CornerLeftUp} label="选择父容器" onClick={()=>select(parent.id)}/>}
    {node.component.type==='source' && <button className="flow-switch" onClick={()=>setInside(insideActive?null:{nodeId:node.id})} disabled={node.locked}>{insideActive?'退出内部编辑':'编辑网页内部'}</button>}
    {insideActive ? <span>单击网页中的元素，拖动选框或调整右侧属性</span> : <>
      {parent.container!=='free' && <button className="flow-switch" onClick={flow} disabled={node.locked}>{free?'恢复排版':'自由移动'}</button>}
      {free && alignments.map(([icon,label,axis,ratio])=><IconButton key={label} icon={icon} label={label} disabled={node.locked} onClick={()=>align(axis,ratio)}/>)}
      {!!node.props.formGroup && !fixed && parent.container==='free' && node.container==='free' && <button className="flow-switch" disabled={node.locked} onClick={separate}>取消组合</button>}
      <span className="tool-spacer"/>
      {!workshop && <button className="flow-switch" onClick={()=>void useStudio.getState().saveMaterial('component').then(()=>notify('已保存到素材库，可跨项目复用'),e=>notify(String(e)))}>存为组件</button>}
      {!fixed && <>
        <IconButton icon={SendToBack} label={free?'置底':'排到开头'} disabled={node.locked || parent.children[0]===node.id} onClick={()=>moveNode(node.id,parent.id,0)}/>
        <IconButton icon={BringToFront} label={free?'置顶':'排到末尾'} disabled={node.locked || parent.children.at(-1)===node.id} onClick={()=>moveNode(node.id,parent.id)}/>
        <i/><IconButton icon={Copy} label="复制图层" onClick={()=>duplicateNode(node.id)}/>
        <IconButton icon={Trash2} label="删除图层" disabled={node.locked} onClick={()=>removeNode(node.id)}/>
      </>}
      <IconButton icon={node.locked?LockKeyhole:UnlockKeyhole} label={node.locked?'解锁图层':'锁定图层'} onClick={()=>updateNode(node.id,{locked:!node.locked})}/>
    </>}
  </div>;
}

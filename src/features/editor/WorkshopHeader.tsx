import { ArrowLeft, Check, Component, Copy, Play, Redo2, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { useStudio } from '../../app/store';
import { IconButton, Modal, type Notify } from '../../components/ui';

import type { SourceElement } from '../../core/effects/SourceView';

async function thumbnail(doc:Document|null) {
  const el=doc?.querySelector<SourceElement>('.design-page > .design-node > [data-node-type="source"] .form-source');
  if (!el?.formCapture || el.dataset.sourceReady!=='true')return;
  const img=new Image();
  img.src=await el.formCapture();
  await img.decode();
  const surface=document.createElement('canvas');
  const scale=Math.min(720/img.width,540/img.height,1);
  surface.width=Math.round(img.width*scale);surface.height=Math.round(img.height*scale);
  surface.getContext('2d')!.drawImage(img,0,0,surface.width,surface.height);
  return surface.toDataURL('image/webp',.86);
}
export function WorkshopHeader({notify,preview,doc}:{doc:Document|null;notify:Notify;preview:()=>void}) {
  const { project, workshop, finishDesign, commit, past, future, undo, redo, savedRevision,saveError } = useStudio();
  const [leaving,setLeaving] = useState(false);
  const [busy,setBusy] = useState(false);
  const root=project!.nodes[project!.nodes[project!.pages[0].rootNodeId].children[0]];
  const chooseKind=workshop!.kind!=='preset' && (root.component.type==='container'||root.component.type==='source');
  const title = {component:'组件设计',layout:'布局设计',preset:'样式设计'}[workshop!.kind];
  async function finish(action:Parameters<typeof finishDesign>[0]) {
    if (busy) return;
    setBusy(true);
    try {
      const poster = (action==='publish'||action==='copy') && root.component.type==='source' ?
        await thumbnail(doc).catch(()=>undefined) : undefined;
      if (useStudio.getState().project!==project) throw new Error('设计已变化，请重新保存');
      await finishDesign(action,poster);
      notify(action==='keep' ? '已保留草稿，可从组件工坊继续' : action==='discard' ? '已放弃草稿' : '已保存到我的素材，可在项目中插入');
    } catch(e) { setBusy(false); notify(String(e)); }
  }
  return <header className="editor-header workshop-header">
    <div className="editor-header-left">
      <IconButton icon={ArrowLeft} label="返回素材库" onClick={()=>setLeaving(true)}/>
      <span className="workshop-mark"><Component size={18}/>{chooseKind ?
        <select aria-label="素材类别" value={workshop!.kind} onChange={e=>{
          useStudio.setState({workshop:{...workshop!,kind:e.target.value as 'layout'|'component'}});
          commit(()=>{});
        }}><option value="component">组件设计</option><option value="layout">布局设计</option></select> : title}</span>
      <span className="header-divider"/>
      <input className="project-name" aria-label="素材名称" maxLength={180} value={project!.name} onChange={e=>commit(p=>{p.name=e.target.value})} />
    </div>
    <div className="editor-header-right">
      <span className="save-indicator">{saveError?'草稿保存失败':savedRevision>=project!.revision ? '草稿已保存':'保存草稿中…'}</span>
      <IconButton icon={Undo2} label="撤销" disabled={!past.length} onClick={undo}/>
      <IconButton icon={Redo2} label="重做" disabled={!future.length} onClick={redo}/>
      <button className="secondary-button" onClick={preview}><Play size={14}/>预览</button>
      {workshop!.originalId && <button disabled={busy} className="secondary-button" onClick={()=>void finish('copy')}><Copy size={14}/>另存副本</button>}
      <button className="primary-button compact" disabled={busy || !project!.name.trim()} onClick={()=>void finish('publish')}><Check size={16}/>{busy?'正在保存…':workshop!.originalId?'更新素材':'保存到素材库'}</button>
    </div>
    {leaving && <Modal title="退出组件工坊" subtitle="保留草稿后，可从组件工坊继续编辑。已保存的素材保持原样。" onClose={()=>setLeaving(false)}>
      <div className="gallery-footer"><button className="secondary-button" disabled={busy} onClick={()=>void finish('discard')}>放弃草稿</button><button className="primary-button" disabled={busy} onClick={()=>void finish('keep')}>保留草稿并退出</button></div>
    </Modal>}
  </header>;
}

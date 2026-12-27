import { useState } from 'react';
import { ArrowUpRight, Clock3, Component, Layers3, PanelsTopLeft, Plus, Type } from 'lucide-react';
import { useStudio } from '../../app/store';
import { starters, type Starter } from '../../core/registry/workshop';
import { Modal, type Notify } from '../../components/ui';
import type { MaterialSummary } from '../../core/registry/library';

function StarterArt({ kind }: { kind: Starter }) {
  return <span className={'starter-art art-'+kind} aria-hidden>
    {kind==='button' ? <b>探索更多 ↗</b> : kind==='text' ? <Type/> : kind==='empty' ? <Plus/> :
     kind==='card' ? <PanelsTopLeft/> : kind==='row' ? <Layers3/> : <><i/><i/><i/></>}
  </span>;
}

export function WorkshopPicker({item,close,notify}: {item?:MaterialSummary;close:()=>void;notify:Notify}) {
  const {beginDesign, hasDraft, library} = useStudio();
  const [busy,setBusy] = useState(false);
  const [replace,setReplace] = useState<Starter>();
  const update = item && library.some(m=>m.id===item.id);
  async function start(kind: Starter|'resume', confirmed = false) {
    if (hasDraft && !confirmed && kind !== 'resume') { setReplace(kind); return; }
    setBusy(true);
    try { await beginDesign(kind,item?.id); }
    catch(e) { notify(String(e)); setBusy(false); }
  }
  return <Modal title={replace?'替换未完成的草稿？':item?.name || '新建组件'} onClose={close}
    subtitle={replace?'替换后原草稿会丢失，已保存的素材不会改变。':item ? (update?'修改个人素材。已插入项目的副本会保持原样。':'从这份设计开始，在素材库中保存个人副本。'):'单独设计组件、布局和样式，保存后可拖入任意项目。'}>
    <div className="workshop-picker">
      {hasDraft && <button className="resume-design" disabled={busy} onClick={()=>void start('resume')}><Clock3 size={17}/>继续上次的草稿<ArrowUpRight size={15}/></button>}
      {replace || item ? <div className="gallery-footer"><button className="secondary-button" onClick={close}>取消</button>
        <button disabled={busy} className="primary-button" onClick={()=>void start(replace ?? 'empty',!!replace)}><Component size={16}/>{replace?'替换草稿并开始':'进入组件工坊'}</button>
      </div> : <div className="starter-grid">{starters.map(([kind,name,description]) =>
        <button disabled={busy} key={kind} onClick={()=>void start(kind)}><StarterArt kind={kind}/><span><strong>{name}</strong><small>{description}</small></span></button>)}</div>}
    </div>
  </Modal>;
}

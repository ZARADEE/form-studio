import { useState } from 'react';
import { Eye, Plus } from 'lucide-react';
import { useStudio } from '../../app/store';
import { builtInMaterials, type MaterialSummary } from '../../core/registry/library';
import { categories, categoryOf, matches, swatch } from '../../core/registry/catalog';
import { Sample } from '../projects/MaterialLibrary';
import { Modal } from '../../components/ui';

export function MaterialShelf({query}:{query:string}) {
  const { addMaterial,library,workshop }=useStudio();
  const [category,setCategory]=useState('');
  const [error,setError]=useState('');
  const [preview,setPreview]=useState<MaterialSummary>();
  const all=[...library,...builtInMaterials].filter(m=>workshop?.kind!=='preset'||m.kind==='preset');
  const found=all.filter(m=>(!category||categoryOf(m)===category)&&matches(m,query));
  async function insert(m:MaterialSummary){
    setError('');
    try {await addMaterial(m.id);setPreview(undefined);}
    catch (e) {setError(String(e));}
  }
  return <>
    <div className="sidebar-section-title">素材库<span>{found.length}</span></div>
    <select className="shelf-filter" aria-label="筛选素材分类" value={category} onChange={e=>setCategory(e.target.value)}>
      <option value="">全部分类</option>
      {categories(all).map(([name,n])=><option key={name} value={name}>{name} · {n}</option>)}
    </select>
    <div className="saved-material-list" key={category+query}>
      {found.map(m=><div key={m.id} className="shelf-entry">
        <button draggable={m.kind!=='preset'} onDragStart={e=>e.dataTransfer.setData('application/x-form-material',m.id)}
          onClick={()=>void insert(m)} title={m.name+' · '+m.description}>
          <span style={m.kind==='preset'?{background:String(swatch(m.id)?.background ?? ''),color:String(swatch(m.id)?.color ?? '')}:undefined}>{m.kind==='preset'?'Aa':m.kind==='layout'?'▦':'▣'}</span>
          <div><strong>{m.name}</strong><small>{m.kind==='preset'?'应用到选中组件':m.description}</small></div>
        </button>
        <button aria-label={'预览 '+m.name} title="预览" onClick={()=>{setError('');setPreview(m);}}><Eye size={14}/></button>
      </div>)}
      {!found.length && <small>没有匹配的素材</small>}
    </div>
    {error && !preview && <p className="error-panel">{error}</p>}
    {preview && <Modal title={preview.name} subtitle={preview.description} onClose={()=>setPreview(undefined)}>
      <Sample item={preview} live/>
      <div className="gallery-footer"><span>{error || categoryOf(preview)}</span><button className="primary-button" onClick={()=>void insert(preview)}><Plus size={15}/>{preview.kind==='preset'?'应用到选中组件':'插入画布'}</button></div>
    </Modal>}
  </>;
}

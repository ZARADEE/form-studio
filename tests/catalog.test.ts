import { expect,it } from 'vitest';
import { builtInMaterials, collectMaterial, insertMaterial, loadReference, materialSchema } from '../src/core/registry/library';
import { catalog, matches } from '../src/core/registry/catalog';
import { finishes } from '../src/core/registry/catalog/presets';
import { createNode,createProject } from '../src/core/registry/materials';
import { publishDraft,workshopDocument } from '../src/core/registry/workshop';
import { parseProject } from '../src/core/schema/project';
import { generateReactFiles } from '../src/core/generators/exportProject';

it('indexes the whole gallery without duplicate identifiers',()=>{
  expect(new Set(builtInMaterials.map(m=>m.id)).size).toBe(180);
  expect(['component','layout','preset'].map(kind=>builtInMaterials.filter(m=>m.kind===kind).length)).toEqual([95,19,66]);
  expect(catalog.filter(m=>matches(m,'CHART 点阵 趋势图')).map(m=>m.id)).toEqual(['form-traffic']);
  expect(catalog.filter(m=>matches(m,'输入 form 配送')).map(m=>m.id)).toEqual(['form-delivery']);
});

it.each(catalog)('round-trips $name through independent native nodes, workshop, project and React export',async ({id,source})=>{
  const original=materialSchema.parse(await loadReference(id));
  const draft=workshopDocument('empty',original);
  const saved=publishDraft(draft);
  expect(saved.builtin).toBe(false);
  expect(saved.source).toBe(source);
  const p=createProject(id);
  const target=p.pages[0].rootNodeId;
  const first=insertMaterial(p,saved,target);
  const second=insertMaterial(p,saved,target);
  p.nodes[first].style.opacity=.1;
  expect(p.nodes[second].style.opacity).toBeUndefined();
  expect(Object.keys(p.nodes)).toHaveLength(1+Object.keys(original.nodes!).length*2);
  const files=generateReactFiles(parseProject(p));
  const exported=parseProject(JSON.parse(String(files['design/project.json'])));
  expect(exported.nodes[second].name).toBe(original.name);
  if(source)expect(String(files['THIRD-PARTY-NOTICES.md'])).toContain(source);
  for(const n of Object.values(exported.nodes)){
    expect(n.component.type).not.toBe('source');
    if(n.component.type==='image')expect(files['public/'+String(n.props.src).slice(2)]).toBeInstanceOf(Uint8Array);
  }
});

it.each(finishes)('applies $name while keeping geometry and hover behavior',async({id,style,hover})=>{
  const p=createProject(id);
  const target=createNode('button',31,42);
  p.nodes[target.id]=target;
  p.nodes[p.pages[0].rootNodeId].children.push(target.id);
  const geometry={width:target.style.width,height:target.style.height};
  const item=materialSchema.parse(await loadReference(id));
  insertMaterial(p,item,target.id);
  expect(target.style).toMatchObject({...geometry,...style});
  expect(target.placement).toEqual({x:31,y:42});
  expect(collectMaterial(p,target.id,'preset').hover).toEqual(hover);
  expect(publishDraft(workshopDocument('preset',item)).style).toMatchObject(style);
  parseProject(p);
});

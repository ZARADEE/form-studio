import JSZip from 'jszip';
import { mkdir, writeFile } from 'node:fs/promises';
import { createProject } from '../src/core/registry/materials';
import { catalog, createCatalogItem } from '../src/core/registry/catalog';
import { newId, parseProject } from '../src/core/schema/project';

const project = createProject('形构精选');
const lessons = ['lunar','dashboard','organize','market','magazine','support'];
const pages = lessons.map((key,i)=>{
  const summary=catalog.find(m=>m.id==='form-'+key)!;
  const material=createCatalogItem({...summary,builtin:true,updatedAt:project.createdAt})!;
  Object.assign(project.nodes,material.nodes);
  const root=project.nodes[material.rootId!];
  root.style.width='100%';
  return {id:newId(),name:summary.name,route:i?'/'+key:'/',rootNodeId:root.id};
});
delete project.nodes[project.pages[0].rootNodeId];
project.pages=pages;
pages.forEach((page,i)=>{
  const root=project.nodes[page.rootNodeId];
  const header=project.nodes[root.children[0]];
  const next=project.nodes[header.children.at(-1)!];
  if(next.component.type!=='button')throw new Error('缺少切页入口');
  next.name='切换示例';
  next.props={text:i===pages.length-1?'回首页 ↗':'下一页 →',pageId:pages[(i+1)%pages.length].id};
  if(!i){
    project.nodes[root.children[2]].props.text='01    /    06      ━━━━━━━';
    const body=project.nodes[root.children[1]];
    const intro=project.nodes[body.children[0]];
    project.nodes[intro.children.at(-1)!].props={text:'浏览示例    →',pageId:pages[1].id};
    header.children.slice(1,-1).forEach((id,k)=>{
      const dest=pages[k?5:3];
      project.nodes[id].props={text:k?'联系':'商店',pageId:dest.id};
    });
  }
});
const zip=new JSZip();
zip.file('manifest.json',JSON.stringify({format:'form-studio',schemaVersion:1,projectFile:'project.json'}));
zip.file('project.json',JSON.stringify(parseProject(project)));
await mkdir('release/examples',{recursive:true});
await writeFile('release/examples/Catalog.form.zip',await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE'}));

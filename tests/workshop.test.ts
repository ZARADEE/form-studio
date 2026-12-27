import { describe, expect, it } from 'vitest';
import { createProject } from '../src/core/registry/materials';
import { insertMaterial,loadReference } from '../src/core/registry/library';
import { publishDraft,workshopDocument,ensureComponentContainer,fitWorkshop } from '../src/core/registry/workshop';
import { groupLayers,ungroupLayers } from '../src/core/commands/group';
import { parseProject } from '../src/core/schema/project';
import { nudge,resize } from '../src/features/editor/geometry';

describe('workshop',()=>{
  it('does not include the editing stage when saving a component',()=>{
    const draft=workshopDocument('card');
    const item=publishDraft(draft);
    expect(Object.keys(item.nodes!)).toHaveLength(6);
    expect(item.nodes![item.rootId!].placement).toEqual({x:0,y:0});
    expect(Object.values(item.nodes!).some(n=>n.name==='工作区')).toBe(false);
  });
  it('keeps existing project instances independent of later updates',async()=>{
    const original=await loadReference('pricing-card');
    const personal=publishDraft(workshopDocument('empty',original));
    expect(personal.id).not.toBe(original.id);
    const project=createProject('Test');
    const inserted=insertMaterial(project,personal,project.pages[0].rootNodeId);
    const edit=workshopDocument('empty',personal);
    ensureComponentContainer(edit.project).style.background='#585e63';
    const next=publishDraft(edit);
    expect(next.id).toBe(personal.id);
    expect(publishDraft(edit,true).id).not.toBe(personal.id);
    expect(project.nodes[inserted].style.background).toBe('#fff');
  });
  it('wraps a leaf in a single reusable container and expands the work area',()=>{
    const d=workshopDocument('button');
    const root=ensureComponentContainer(d.project);
    resize(root,'desktop',900,650);
    fitWorkshop(d.project);
    expect(d.project.breakpoints[0].width).toBeGreaterThan(900);
    expect(publishDraft(d).nodes![root.children[0]].hover?.color).toBe('#23312b');
  });
  it('round trips a saved style including hover without copying dimensions',()=>{
    const d=workshopDocument('preset');
    const root=d.project.nodes[d.project.nodes[d.project.pages[0].rootNodeId].children[0]];
    root.hover={color:'#aaaaaa'};root.hoverDuration=450;
    const preset=publishDraft(d);
    expect(preset.style).not.toHaveProperty('height');
    const target=workshopDocument('empty');
    const n=ensureComponentContainer(target.project);
    insertMaterial(target.project,preset,n.id);
    expect(n.hoverDuration).toBe(450);
    expect(n.hover).toEqual(root.hover);
    expect(n.style.height).toBe(340);
  });
  it('preserves child positions during grouping and moves them together when ungrouped',()=>{
    const {project}=workshopDocument('card');
    const parent=ensureComponentContainer(project);
    const [a,b]=parent.children.slice(-2);
    const points=Object.fromEntries([b,a].map(k=>[k,{...project.nodes[k].placement,width:140,height:46}]));
    const id=groupLayers(project,points);
    expect(project.nodes[id].children).toEqual([a,b]);
    parseProject(project);
    nudge(project,project.nodes[id],'desktop',10,40);
    ungroupLayers(project,id);
    expect(project.nodes[a].placement).toEqual({x:points[a].x+10,y:points[a].y+40});
    expect(project.nodes[b].placement).toEqual({x:points[b].x+10,y:points[b].y+40});
    expect(()=>parseProject(project)).not.toThrow();
  });
  it('respects locked children and breakpoint specific edits',()=>{
    const {project}=workshopDocument('card');
    const n=project.nodes[ensureComponentContainer(project).children[0]];
    const base={...n.placement};n.locked=true;
    nudge(project,n,'desktop',6,7);
    expect(n.placement).toEqual(base);
    n.locked=false;
    nudge(project,n,'mobile',10,10);
    resize(n,'mobile',120,80);
    expect(n.responsive.mobile).toMatchObject({width:120,height:80,left:base.x+10});
    expect(n.style.width).toBe(392);
  });
});

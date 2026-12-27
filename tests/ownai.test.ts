import { describe, expect, it } from 'vitest';
import { collectMaterial, insertMaterial, loadReference, referenceMaterials } from '../src/core/registry/library';
import { createProject } from '../src/core/registry/materials';
import { parseProject } from '../src/core/schema/project';
import { generateReactFiles } from '../src/core/generators/exportProject';

describe('OwnAI collection', () => {
  it('keeps links traceable and darkroom separate from dark presets', () => {
    expect(new Set(referenceMaterials.map(m=>m.id)).size).toBe(referenceMaterials.length);
    expect(new Set(referenceMaterials.map(m=>m.source)).size).toBe(8);
    for (const m of referenceMaterials) expect(m.source).toMatch(/^https:\/\/ownai\.icu\/prompts\/\d{19}$/);
    expect(referenceMaterials.find(m=>m.id==='darkroom')?.kind).toBe('layout');
  });
  it.each(['bento-board','bento-growth','bento-orbit','pricing','pricing-card','track'])('creates independent layers for %s and includes actual sources in export', async id => {
    const material = await loadReference(id);
    const project = createProject('Design');
    const root = project.pages[0].rootNodeId;
    const first = insertMaterial(project,material,root);
    const second = insertMaterial(project,material,root);
    expect(first).not.toBe(second);
    expect(project.nodes[first].children.length).toBeGreaterThan(1);
    const files = generateReactFiles(parseProject(project));
    expect(String(files['THIRD-PARTY-NOTICES.md'])).toContain(material.source);
    if(id==='track') expect(Object.keys(files).some(path=>path.endsWith('.webp'))).toBe(true);
  });
  it('keeps geometry and layout when applying a saved style', () => {
    const project = createProject('Style');
    const root = project.pages[0].rootNodeId;
    const style = collectMaterial(project,root,'preset');
    expect(style.style).not.toHaveProperty('width');
    project.nodes[root].style.height = 300;
    insertMaterial(project,style,root);
    expect(project.nodes[root].style.height).toBe(300);
  });
});

import { describe, expect, it } from 'vitest';
import { createNode, createProject } from '../src/core/registry/materials';
import { moveNode, removeSubtree } from '../src/core/commands/document';
import { parseProject } from '../src/core/schema/project';
import { generateReactFiles } from '../src/core/generators/exportProject';
import { collectMaterial, insertMaterial, loadReference } from '../src/core/registry/library';

describe('project document integrity', () => {
  it('round trips the mixed-layout example without losing its animation or embedded asset', () => {
    const project = createProject('验证项目', true);
    expect(parseProject(JSON.parse(JSON.stringify(project)))).toEqual(project);
    expect(new Set(Object.values(project.nodes).map(node => node.container)).size).toBe(4);
  });
  it('rejects a cycle instead of recursing indefinitely', () => {
    const project = createProject('cycle');
    const root = project.nodes[project.pages[0].rootNodeId]; root.children.push(root.id);
    expect(() => parseProject(project)).toThrow('循环');
  });
  it('rejects dangling nodes and ambiguous page routes', () => {
    const project = createProject('invalid');
    const node = createNode('text'); project.nodes[node.id] = node;
    expect(() => parseProject(project)).toThrow('未挂载');
    delete project.nodes[node.id];
    project.pages.push({ ...project.pages[0], id: 'second' });
    expect(() => parseProject(project)).toThrow('重复');
  });
  it('rejects invalid dates and IDs before they can break project cards or canvas selectors', () => {
    const project = createProject('malformed');
    project.updatedAt = 'invalid';
    expect(() => parseProject(project)).toThrow();
    project.updatedAt = new Date().toISOString();
    project.nodes[project.pages[0].rootNodeId].id = 'bad"]';
    expect(() => parseProject(project)).toThrow();
  });
  it('preserves unique parentage when moving nested content, and prevents cycles', () => {
    const project = createProject('move', true);
    const root = project.nodes[project.pages[0].rootNodeId];
    const grid = Object.values(project.nodes).find(node => node.container === 'grid')!;
    const card = project.nodes[grid.children[1]];
    expect(moveNode(project, grid.id, card.id)).toBe(false);
    expect(moveNode(project, card.id, root.id, 0)).toBe(true);
    expect(grid.children).not.toContain(card.id);
    expect(root.children[0]).toBe(card.id);
    expect(() => parseProject(project)).not.toThrow();
  });
  it('removes a complete subtree and protects page roots', () => {
    const project = createProject('delete', true);
    const rootId = project.pages[0].rootNodeId;
    const grid = Object.values(project.nodes).find(node => node.container === 'grid')!;
    const count = Object.keys(project.nodes).length;
    removeSubtree(project, rootId);
    expect(Object.keys(project.nodes)).toHaveLength(count);
    removeSubtree(project, grid.id);
    expect(project.nodes[grid.id]).toBeUndefined();
    expect(() => parseProject(project)).not.toThrow();
  });
});

describe('reusable material integrity', () => {
  it('copies nested layouts with fresh IDs and removes cross-project page references', async () => {
    const original = createProject('source', true);
    const button = Object.values(original.nodes).find(n => n.component.type === 'button')!;
    button.props.pageId = original.pages[0].id;
    const material = collectMaterial(original, original.pages[0].rootNodeId, 'layout');
    const target = createProject('target');
    const first = insertMaterial(target, material, target.pages[0].rootNodeId);
    const second = insertMaterial(target, material, target.pages[0].rootNodeId);
    expect(first).not.toBe(second);
    expect(Object.keys(target.nodes).some(id => !!original.nodes[id])).toBe(false);
    expect(Object.values(target.nodes).some(n => !!n.props.pageId)).toBe(false);
    expect(() => parseProject(target)).not.toThrow();
  });
  it('rejects cyclic material graphs before a document is committed', () => {
    const project = createProject('source'); const material = collectMaterial(project, project.pages[0].rootNodeId, 'layout');
    material.nodes![material.rootId!].children.push(material.rootId!);
    expect(() => insertMaterial(createProject('target'), material, 'missing')).toThrow();
    const target = createProject('target');
    expect(() => insertMaterial(target, material, target.pages[0].rootNodeId)).toThrow('素材结构无效');
  });
  it('applies a preset without creating orphan nodes', async () => {
    const project = createProject('preset'); const rootId = project.pages[0].rootNodeId;
    insertMaterial(project, await loadReference('pitwall-dark'), rootId);
    expect(project.nodes[rootId].style.background).toBe('#0d0809');
    expect(Object.keys(project.nodes)).toHaveLength(1);
    expect(() => parseProject(project)).not.toThrow();
  });
});

describe('independent React output', () => {
  it('emits the shared renderer and externalizes embedded images into portable resources', () => {
    const project = createProject('export', true);
    const files = generateReactFiles(project);
    const data = JSON.parse(String(files['design/project.json']));
    const image = Object.values(data.nodes).find((node: any) => node.component.type === 'image') as any;
    expect(image.props.src).toMatch(/^\.\/assets\/.+\.svg$/);
    expect(files[`public/${image.props.src.slice(2)}`]).toBeInstanceOf(Uint8Array);
    expect(String(files['src/core/renderer/ProjectRenderer.tsx'])).toContain('export function ProjectRenderer');
    expect(String(files['src/core/effects/ShaderView.tsx'])).toContain('dataset.shaderTime');
    expect(String(Object.values(project.nodes).find(node => node.component.type === 'image')!.props.src)).toMatch(/^data:/);
    expect(() => parseProject(data)).not.toThrow();
  });
  it('keeps user text as JSON data instead of embedding it as executable code', () => {
    const project = createProject('text', true);
    const node = Object.values(project.nodes).find(node => node.component.type === 'text')!;
    node.props.text = '</script><img src=x onerror=alert(1)> ${dangerous} `';
    const files = generateReactFiles(project);
    expect(String(files['src/App.tsx'])).not.toContain(String(node.props.text));
    expect(JSON.parse(String(files['design/project.json'])).nodes[node.id].props.text).toBe(node.props.text);
  });
});

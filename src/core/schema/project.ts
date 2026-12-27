import { z } from 'zod';

export const componentTypes = ['container', 'text', 'image', 'button', 'input', 'shader', 'source'] as const;
export const fieldTypes = ['text','search','email','number','date','textarea','select','checkbox','range','switch'] as const;
export type ComponentType = (typeof componentTypes)[number];
const finite = z.number().finite();
const identifier = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/, 'ID 只能包含字母、数字、下划线与连字符');
const style = z.record(z.string(), z.union([z.string().max(2000), finite])).default({});
export const nodeSchema = z.object({
  id: identifier,
  component: z.object({ type: z.enum(componentTypes), version: z.literal(1) }),
  name: z.string().max(200),
  children: z.array(identifier),
  props: z.record(z.string(), z.union([z.string().max(15_000_000), finite, z.boolean()])),
  container: z.enum(['free', 'flex', 'grid']).optional(),
  placement: z.object({ x: finite, y: finite }),
  style,
  hover: style.removeDefault().optional(),
  hoverDuration: finite.min(0).max(5000).optional(),
  responsive: z.record(z.string(), style).default({}),
  hidden: z.boolean().default(false),
  locked: z.boolean().default(false),
  motion: z.object({ enabled: z.boolean(), duration: finite.min(0.1).max(30), distance: finite.min(0).max(300), delay: finite.min(0).max(30) }),
});
export const projectSchema = z.object({
  schemaVersion: z.literal(1),
  id: identifier,
  name: z.string().min(1).max(200),
  revision: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  pages: z.array(z.object({ id: identifier, name: z.string(), route: z.string().startsWith('/'), rootNodeId: identifier })).min(1).max(100),
  nodes: z.record(identifier, nodeSchema),
  breakpoints: z.array(z.object({ id: identifier, name: z.string(), width: finite.min(240).max(3840) })).min(1),
  tokens: z.object({ background: z.string(), foreground: z.string(), accent: z.string() }),
  duration: finite.min(1).max(120),
});

export type DesignNode = z.infer<typeof nodeSchema>;
export type ProjectDocument = z.infer<typeof projectSchema>;
export type PageDocument = ProjectDocument['pages'][number];
export type NodeStyle = DesignNode['style'];

/** Imports and generated output share the same validation boundary. */
export function parseProject(input: unknown): ProjectDocument {
  const project = projectSchema.parse(input);
  if (Object.keys(project.nodes).length > 10000) throw new Error('项目超过 10000 个节点');
  const visited = new Set<string>();
  const pageIds = new Set<string>();
  const routes = new Set<string>();
  function visit(id: string, ancestors: Set<string>) {
    const node = project.nodes[id];
    if (!node || node.id !== id) throw new Error(`节点引用无效：${id}`);
    if (ancestors.has(id)) throw new Error(`节点存在循环嵌套：${node.name}`);
    if (visited.has(id)) throw new Error(`节点被重复引用：${node.name}`);
    if (ancestors.size > 80) throw new Error('组件嵌套超过 80 层');
    if (node.component.type !== 'container' && node.children.length) throw new Error(`${node.name} 不支持子节点`);
    if (node.component.type === 'container' && !node.container) throw new Error(`${node.name} 缺少布局模式`);
    visited.add(id);
    const next = new Set(ancestors).add(id);
    node.children.forEach(child => visit(child, next));
  }
  for (const page of project.pages) {
    if (pageIds.has(page.id) || routes.has(page.route)) throw new Error('页面 ID 或路由重复');
    if (project.nodes[page.rootNodeId]?.component.type !== 'container') throw new Error('页面根节点必须是容器');
    pageIds.add(page.id);
    routes.add(page.route);
    visit(page.rootNodeId, new Set());
  }
  if (visited.size !== Object.keys(project.nodes).length) throw new Error('项目包含未挂载的节点');
  for (const node of Object.values(project.nodes)) {
    if (node.props.pageId && !pageIds.has(String(node.props.pageId))) throw new Error(`${node.name} 引用了不存在的页面`);
  }
  return project;
}

export function parentOf(project: ProjectDocument, nodeId: string) {
  return Object.values(project.nodes).find(node => node.children.includes(nodeId));
}

export const newId = () => crypto.randomUUID();


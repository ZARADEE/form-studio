import { parentOf, type ProjectDocument } from '../schema/project';

export function removeSubtree(project: ProjectDocument, id: string) {
  if (project.pages.some(page => page.rootNodeId === id)) return;
  const parent = parentOf(project, id);
  if (!parent) return;
  parent.children = parent.children.filter(child => child !== id);
  const remove = (nodeId: string) => {
    project.nodes[nodeId].children.forEach(remove);
    delete project.nodes[nodeId];
  };
  remove(id);
}

export function moveNode(project: ProjectDocument, id: string, targetId: string, index?: number) {
  const target = project.nodes[targetId];
  const previous = parentOf(project, id);
  if (!previous || target?.component.type !== 'container' || id === targetId) return false;
  let ancestor = target;
  while (ancestor) {
    if (ancestor.id === id) return false;
    ancestor = parentOf(project, ancestor.id)!;
  }
  previous.children = previous.children.filter(child => child !== id);
  target.children.splice(index ?? target.children.length, 0, id);
  return true;
}


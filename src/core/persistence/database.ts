import Dexie, { type EntityTable } from 'dexie';
import type { ProjectDocument } from '../schema/project';
import { materialSchema, type LibraryMaterial } from '../registry/library';

import type { Draft } from '../registry/workshop';
const database = new Dexie('form-studio-v1') as Dexie & { drafts: EntityTable<Draft & { key: string }, "key">; projects: EntityTable<ProjectDocument, 'id'>; settings: EntityTable<{ key: string; value: boolean }, 'key'>; materials: EntityTable<LibraryMaterial, 'id'> };
database.version(1).stores({ projects: 'id, updatedAt, name' });
database.version(2).stores({ projects: 'id, updatedAt, name', settings: 'key' });
database.version(3).stores({ projects: 'id, updatedAt, name', settings: 'key', materials: 'id, kind, updatedAt' });
database.version(4).stores({ drafts:'key' });
export const readDraft = () => database.drafts.get('current');
export const writeDraft = (draft: Draft) => database.drafts.put({ key:'current', ...draft });
export const clearDraft = () => database.drafts.delete('current');
export async function publishMaterial(material: LibraryMaterial) {
  await database.transaction('rw',database.materials,database.drafts,async () => {
    await saveMaterial(material);
    await clearDraft();
  });
}
export async function listMaterials() { return database.materials.orderBy('updatedAt').reverse().toArray(); }
export async function saveMaterial(input: LibraryMaterial) { await database.materials.put(materialSchema.parse(input)); }
export async function deleteMaterial(id: string) { await database.materials.delete(id); }

export async function listProjects() { return database.projects.orderBy('updatedAt').reverse().toArray(); }
export async function saveProject(project: ProjectDocument) {
  return database.transaction('rw', database.projects, async () => {
    const previous = await database.projects.get(project.id);
    if (!previous || previous.revision <= project.revision) await database.projects.put(project);
  });
}
export async function deleteProject(id: string) { await database.projects.delete(id); }
export async function hasInitialized() { return (await database.settings.get('initialized'))?.value === true; }
export async function markInitialized() { await database.settings.put({ key: 'initialized', value: true }); }


import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { flushSave, useStudio } from './store';
import { openNativeProject } from '../core/platform/desktop';
import { downloadBlob, safeFilename } from '../core/capture/capture';
import { exportDesignProject, exportReactProject, readDesignProject } from '../core/generators/exportProject';
import { ProjectLibrary } from '../features/projects/ProjectLibrary';
const Editor = lazy(() => import('../features/editor/Editor').then(module => ({ default: module.Editor })));

export default function App() {
  const project = useStudio(s => s.project);
  const [notice, setNotice] = useState('');
  const toast = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const notify = useCallback((message: string) => { clearTimeout(timer.current); setNotice(message); timer.current = setTimeout(() => setNotice(''), 6500); }, []);
  useEffect(() => { void useStudio.getState().initialize(); return () => clearTimeout(timer.current); }, []);
  useEffect(() => window.formDesktop?.onCommand(async command => {
    try {
      const state = useStudio.getState();
      if (command === 'before-close') { await flushSave(); window.formDesktop?.closeReady(); return; }
      if (state.workshop && command !== 'save-local') { notify('请先保存组件并返回素材库'); return; }
      if (command === 'new-project') { await flushSave(); await state.createProject('未命名项目'); return; }
      if (command === 'open-project') { const file = await openNativeProject(); if (file) { await flushSave(); await state.importProject(await readDesignProject(file)); } return; }
      if (!state.project) { notify('请先打开一个项目'); return; }
      if (command === 'save-local') { await flushSave(); notify(state.workshop?'草稿已保存到本地':'项目已保存到本地'); return; }
      const blob = command === 'export-react' ? await exportReactProject(state.project) : await exportDesignProject(state.project);
      const filename = `${safeFilename(state.project.name)}${command === 'export-react' ? '-react.zip' : '.form.zip'}`;
      if (await downloadBlob(blob, filename)) notify('文件已保存');
    } catch (error) { notify(`操作失败：${String(error)}`); }
  }), [notify]);
  useEffect(() => { if (notice && toast.current && !toast.current.matches(':popover-open')) toast.current.showPopover(); }, [notice]);
  return <><Suspense fallback={<div className="empty-state">正在打开设计工作台…</div>}>{project ? <Editor key={project.id} notify={notify} /> : <ProjectLibrary notify={notify} />}</Suspense>{notice && <div className="toast" role="status" ref={toast} popover="manual"><Check size={16} /><span>{notice}</span><button aria-label="关闭提示" onClick={() => setNotice('')}><X size={14} /></button></div>}</>;
}

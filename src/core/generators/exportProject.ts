import JSZip from 'jszip';
import { parseProject, type ProjectDocument } from '../schema/project';
import manifest from '../../../package.json';
import rendererSource from '../renderer/ProjectRenderer.tsx?raw';
import rendererStyles from '../renderer/renderer.css?raw';
import shaderSource from '../effects/ShaderView.tsx?raw';
import schemaSource from '../schema/project.ts?raw';
import clockSource from '../runtime/usePlayback.ts?raw';
import advancedSource from '../effects/SourceView.tsx?raw';
import adapterSource from '../effects/source-adapter.bundle.js?raw';
import platformTypes from '../platform/desktop.ts?raw';
import threeLicense from '../../assets/materials/THREE-LICENSE.txt?raw';
import tailwindLicense from '../../assets/materials/TAILWIND-LICENSE.txt?raw';

export type GeneratedFiles = Record<string, string | Uint8Array>;

const exportedApp = `import { useEffect, useState } from 'react';
import data from '../design/project.json';
import { parseProject } from './core/schema/project';
import { ProjectRenderer } from './core/renderer/ProjectRenderer';
import { usePlayback } from './core/runtime/usePlayback';
const project = parseProject(data);
export default function App() {
  const [route, setRoute] = useState(location.hash.slice(1) || '/');
  const [width, setWidth] = useState(window.innerWidth);
  const fixed = new URLSearchParams(location.search).get('time');
  const clock = usePlayback(project.duration, fixed === null);
  useEffect(() => {
    const resize = () => setWidth(window.innerWidth);
    const navigate = () => setRoute(location.hash.slice(1) || '/');
    window.addEventListener('resize', resize); window.addEventListener('hashchange', navigate);
    return () => { window.removeEventListener('resize', resize); window.removeEventListener('hashchange', navigate); };
  }, []);
  useEffect(() => { if (fixed !== null) clock.seek(Number(fixed) || 0); }, [fixed]);
  const page = project.pages.find(p => p.route === route) ?? project.pages[0];
  return <ProjectRenderer project={project} pageId={page.id} width={Math.min(width, project.breakpoints[0].width)} time={clock.time}
    onNavigate={id => { const target = project.pages.find(p => p.id === id); if (target) location.hash = target.route; }} />;
}`;

/** Generate from the actual renderer source, so preview and output cannot drift into two implementations. */
export function generateReactFiles(input: ProjectDocument): GeneratedFiles {
  const original = parseProject(input);
  const sources = [...new Set(Object.values(original.nodes).map(n=>String(n.props.sourceUrl ?? '')).filter(url=>/^https:\/\/ownai\.icu\/prompts\/\d+$/.test(url)))];
  const project = structuredClone(original);
  const files: GeneratedFiles = {};
  for (const node of Object.values(project.nodes)) {
    if (node.component.type !== 'image' || typeof node.props.src !== 'string') continue;
    const match = node.props.src.match(/^data:image\/(png|jpeg|webp|gif|svg\+xml)(;base64)?,(.*)$/s);
    if (!match) continue;
    const extension = match[1] === 'svg+xml' ? 'svg' : match[1] === 'jpeg' ? 'jpg' : match[1];
    const path = `assets/${node.id}.${extension}`;
    files[`public/${path}`] = match[2] ? Uint8Array.from(atob(match[3]), c => c.charCodeAt(0)) : new TextEncoder().encode(decodeURIComponent(match[3]));
    node.props.src = `./${path}`;
  }
  const deps = manifest.dependencies;
  const dev = manifest.devDependencies;
  const packageJson = {
    name: 'form-exported-project', private: true, version: '1.0.0', type: 'module',
    scripts: { dev: 'vite --host 127.0.0.1', build: 'tsc --noEmit && vite build', preview: 'vite preview --host 127.0.0.1' },
    engines: manifest.engines,
    dependencies: { react: deps.react, 'react-dom': deps['react-dom'], three: deps.three, '@react-three/fiber': deps['@react-three/fiber'], zod: deps.zod },
    devDependencies: { vite: dev.vite, typescript: dev.typescript, '@vitejs/plugin-react': dev['@vitejs/plugin-react'], '@types/react': dev['@types/react'], '@types/react-dom': dev['@types/react-dom'], '@types/three': dev['@types/three'] },
  };
  return {
    ...files,
    'package.json': JSON.stringify(packageJson, null, 2),
    'index.html': '<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width, initial-scale=1.0"/><link rel="icon" href="data:,"/><title>FORM Project</title></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>',
    'vite.config.ts': "import { defineConfig } from 'vite'; import react from '@vitejs/plugin-react'; export default defineConfig({ plugins: [react()], base: './' });",
    'tsconfig.json': JSON.stringify({ compilerOptions: { target: 'ES2022', lib: ['ES2022', 'DOM', 'DOM.Iterable'], module: 'ESNext', moduleResolution: 'Bundler', jsx: 'react-jsx', strict: true, skipLibCheck: true, esModuleInterop: true, resolveJsonModule: true, noEmit: true }, include: ['src'] }, null, 2),
    'design/project.json': JSON.stringify(project, null, 2),
    'src/main.tsx': "import { createRoot } from 'react-dom/client'; import App from './App'; import './core/renderer/renderer.css'; import './styles.css'; createRoot(document.getElementById('root')!).render(<App />);",
    'src/vite-env.d.ts': '/// <reference types="vite/client" />\n',
    'src/App.tsx': exportedApp,
    'src/styles.css': 'html,body,#root{margin:0;min-height:100%;} body{background:#20231e;} #root{display:flex;justify-content:center;align-items:flex-start;min-height:100vh;}',
    'src/core/renderer/ProjectRenderer.tsx': rendererSource,
    'src/core/renderer/renderer.css': rendererStyles,
    'src/core/effects/ShaderView.tsx': shaderSource,
    'src/core/effects/SourceView.tsx': advancedSource,
    'src/core/effects/source-adapter.bundle.js': adapterSource,
    'src/core/platform/desktop.ts': platformTypes,
    'THIRD-PARTY-NOTICES.md': ['# 素材来源', ...sources, '请在对外发布前核对模板、图片与字体的授权。', '## Three.js', threeLicense, ...(sources.some(s => s.endsWith('/2132836069076938753')) ? ['## Tailwind CSS', tailwindLicense] : [])].join('\n\n'),
    'src/core/schema/project.ts': schemaSource,
    'src/core/runtime/usePlayback.ts': clockSource,
    'README.md': `# ${original.name}\n\n由形构导出的 React + TypeScript 项目。\n\n## 运行\n\n需要 Node.js 20.19+ 或 22.12+。\n\n\`\`\`sh\nnpm install\nnpm run dev\n\`\`\`\n\n生产构建使用 \`npm run build\`。页面使用 hash 路由，支持静态服务器部署。资源位于 public/assets。\n\n动画默认播放；使用查询参数 \`?time=2\` 可固定在第 2 秒，便于核对效果图。\n\n设计数据位于 design/project.json。要返回形构继续编辑，请使用编辑器另行导出的 .form.zip 项目包。\n`,
  };
}

async function zipFiles(files: GeneratedFiles) {
  const zip = new JSZip();
  Object.entries(files).forEach(([path, contents]) => zip.file(path, contents));
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}

export async function exportReactProject(project: ProjectDocument) { return zipFiles(generateReactFiles(project)); }

export async function exportDesignProject(project: ProjectDocument) {
  parseProject(project);
  return zipFiles({
    'manifest.json': JSON.stringify({ format: 'form-studio', schemaVersion: 1, projectFile: 'project.json' }),
    'project.json': JSON.stringify(project, null, 2),
  });
}

export async function readDesignProject(file: File) {
  if (file.size > 50 * 1024 * 1024) throw new Error('项目包不能超过 50 MB');
  if (file.name.endsWith('.json')) return parseProject(JSON.parse(await file.text()));
  const zip = await JSZip.loadAsync(file);
  const manifestFile = zip.file('manifest.json');
  if (!manifestFile) throw new Error('项目包缺少 manifest.json');
  const manifest = JSON.parse(await manifestFile.async('string'));
  if (manifest.format !== 'form-studio' || manifest.schemaVersion !== 1 || manifest.projectFile !== 'project.json') throw new Error('无法识别该版本的项目包');
  const data = zip.file('project.json'); if (!data) throw new Error('项目包缺少 project.json');
  return parseProject(JSON.parse(await data.async('string')));
}

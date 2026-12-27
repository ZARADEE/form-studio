# 技术架构

M1 已验证并采用自有 Schema、共享 DOM 渲染器与 Moveable 操作层，具体证据见 [M1 实现记录](05-m1-results.md)。本文保留完整产品架构，已实现边界以实施步骤和阶段记录为准。

## 1. 总体选择

建议采用 React + TypeScript + Vite，建设自有项目数据模型、组件注册表与共享渲染器，组合成熟的拖动、存储、3D 与导出基础库。

选择该路线的原因是产品同时要求自由摆放、响应式布局、React 源码导出、时间轴与 3D。统一的数据模型能明确表示这些能力，并让保存、预览和导出复用它们。编辑器内核的开发成本需要通过前期小型验证控制。

```mermaid
flowchart TD
    A[项目库 / 素材库 / 编辑器] --> B[命令与项目状态]
    B --> C[带版本的 Project Schema]
    C --> D[共享组件注册表与渲染器]
    D --> E[隔离画布]
    D --> F[预览页面]
    C --> G[React 代码生成器]
    G --> H[独立 React 项目]
    F --> I[冻结时间与数据 / 图片捕获]
    I --> J[PNG / 长图 / PDF]
    C --> K[本地存储与项目包]
    L[数据请求 / 交互 / 动画时钟] --> D
```

## 2. 候选内核比较

| 路线 | 与本项目的关系 | 本次建议 |
| --- | --- | --- |
| GrapesJS | 已有组件、区块、图层、样式与存储体系，适合 HTML/CSS 页面搭建；React 项目输出与高级运行时需要适配 | 保留为比较基线 |
| Craft.js | 提供 React 组件编辑、嵌套和编辑状态序列化；独立项目生成、自由变换和高级时间轴仍需建设 | 在前期验证中比较成本 |
| 自有 Schema + DOM 渲染 + 操作库 | 数据、布局和输出规则可统一；需要建设命令、选择、拖放与历史记录 | 推荐方向，先通过技术验证 |

这些结论基于库的官方定位及本产品需求。M1 已通过自有 Schema 路线的关键验证，选用该路线；Craft.js 和 GrapesJS 保留为选型比较记录，本次没有接入或进行性能基准比较。

## 3. 建议技术栈

| 模块 | 技术 | 用途 |
| --- | --- | --- |
| 应用与模板 | React、TypeScript、Vite | 编辑器和导出项目 |
| 状态 | Zustand | 项目状态、选择状态与界面状态 |
| 数据校验 | Zod | 项目包校验、Schema 版本与迁移 |
| 自由布局操作 | Moveable | 拖动、尺寸、组合与吸附 |
| 结构拖放 | dnd-kit 候选 | 素材、图层和 Flex / Grid 重排；与自由布局分配明确手势 |
| 持久化 | IndexedDB + Dexie | 项目、素材、资源 Blob、缩略图与保存事务 |
| DOM 动画 | Web Animations API | 关键帧播放、暂停、定位与片段控制 |
| 3D / Shader | Three.js + React Three Fiber | 场景组件、模型、材质、Shader 参数与定格 |
| DOM 截图 | html-to-image 候选 | 页面图片与缩略图；先验证字体、长页及 Canvas |
| 代码与资源打包 | JSZip 候选 | 独立模板和可编辑项目包 |
| PDF | 待截图验证后选择 | 将页面图排入 PDF，测量体积与分页表现 |
| 验证 | Vitest、Playwright 候选 | 数据变换、输出构建、关键交互和渲染对照 |

依赖版本在初始化时根据官方发布与兼容要求固定，并提交锁文件。特别检查 React、React Three Fiber、Three.js 的版本组合。

## 4. 项目结构

采用单仓单应用，在源码中保持模块边界。M1 生成器直接打包同一份渲染器、Shader 与动画时钟源码，导出项目可以独立运行。

```text
src/
  app/                 路由、入口与应用外壳
  features/
    projects/          项目库
    materials/         素材库
    editor/            画布、属性、图层与页面管理
    timeline/          时间轴与关键帧编辑
    export/            导出任务界面
  core/
    schema/            项目类型、校验、版本迁移
    commands/          项目操作与撤销重做
    layout/            坐标、断点、布局转换
    registry/          组件定义与素材版本
    renderer/          页面与节点渲染
    runtime/           数据、事件、动画时钟
    effects/           3D 与 Shader 适配器
    generators/        React、样式与项目清单生成
    capture/           定格、截图、拼接和 PDF
    persistence/       IndexedDB 与项目包
  components/          编辑器通用界面组件
  styles/              编辑器自身样式
```

## 5. 数据模型

以下为领域结构草案，正式类型与校验在 M1 建立。

```ts
interface ProjectDocument {
  schemaVersion: number;
  id: string;
  name: string;
  revision: number;
  pages: PageDocument[];
  nodes: Record<string, DesignNode>;
  breakpoints: BreakpointDefinition[];
  tokens: DesignTokens;
  resources: Record<string, ResourceReference>;
  materialVersions: MaterialVersionReference[];
  dataSources: DataSourceDefinition[];
  timelines: TimelineDefinition[];
  exportSettings: ExportSettings;
}

interface PageDocument {
  id: string;
  name: string;
  route: string;
  rootNodeId: string;
}

interface DesignNode {
  id: string;
  component: { type: string; version: number };
  name: string;
  children: string[];
  props: Record<string, JsonValue>;
  container?: ContainerLayout; // free | flex | grid
  placement: NodePlacement;   // 相对父容器的定位、尺寸或网格位置
  style: NodeStyle;
  states: Record<string, NodeOverride>;
  responsive: Record<string, NodeOverride>;
  events: EventBinding[];
  bindings: DataBinding[];
  hidden: boolean;
  locked: boolean;
}
```

### 5.1 数据约束

- 所有页面和节点共享唯一 ID；项目包导入时检查缺失引用、重复 ID 与循环嵌套。
- 节点只存 `children`；父子索引由文档派生，减少双向结构不一致。
- 持久数据使用可序列化值；函数、DOM、GPU 对象与临时 Blob URL 留在运行时。
- 资源使用逻辑资源 ID，在运行或导出时解析成 Blob URL 或相对文件路径。
- 样式保留 px、百分比、auto、内容尺寸等语义；断点与状态具有确定的合并顺序。
- 字段绑定使用结构化路径和受支持的转换；事件使用动作定义，由运行时解释并由生成器输出。
- 布局、透明度等同一属性在拖动、响应式、悬停和动画之间需要明确优先级，禁止多个系统各自累加同一变换。
- 插入素材时重映射其节点、事件、绑定和时间轴引用；组件版本随项目固定。

### 5.2 组件注册表

每类组件声明默认属性、可编辑字段、可接受的子节点、样式能力、数据绑定能力、事件、渲染器、生成规则与依赖。

高级效果额外声明 `seek(time)`、`ready()`、`capture()` 和 `dispose()` 等适配能力，以支持预览同步、导出与资源释放。对有随机行为的效果固定种子。

## 6. 画布与布局

画布使用真实 DOM 渲染，便于保留前端排版、表单和可访问性语义。画布运行在同源隔离 iframe，组件样式在其中作用；编辑器面板位于外层应用。

选择框与拖动控制挂在画布内部。M1 使用 React Portal 向同源 iframe 渲染，与外层共享 Zustand 状态；已验证缩放和素材跨边界拖入。若后续将画布拆为独立应用，再引入带版本、消息类型和 revision 的通信协议。

- 屏幕、画布、父容器局部坐标分开处理；保存布局值时消除画布缩放与滚动偏移。
- 自由布局修改定位与尺寸；Flex 修改插入顺序、间距和对齐；Grid 修改顺序、行列和跨度。
- 跨容器移动时根据目标布局生成明确的放置结果；布局转换由可撤销命令提交。
- 拖动过程维护临时交互状态，结束时形成一次历史操作；连续输入属性时合并事务。
- 编辑态由选择层处理点击，预览态运行真实按钮、链接与表单。

M1 必须验证 iframe、缩放和 Moveable 的坐标组合，以及键盘焦点和素材跨画布拖入。若候选操作库不能可靠处理，先调整该边界再扩大功能。

## 7. 保存与历史记录

命令层统一执行新增、删除、移动、重排、属性更新和页面操作，并记录可撤销变更。拖动产生一次历史事务，跨项目切换时清理会话历史。

保存以 revision 标记快照，使用 IndexedDB 事务写入设计与引用。成功落盘后更新“已保存”；较旧保存完成时不能覆盖更新 revision 的状态。显示配额不足、写入失败与恢复入口。

Blob 与节点引用分开存储，并在替换项目或删除素材后清理未引用资源。用户可通过独立项目包备份与迁移浏览器数据。

## 8. 数据与交互运行时

每个数据源定义请求输入、字段映射、示例响应和状态。预览启动请求时建立取消与竞争处理，页面切换后释放失效请求。表单校验成功后提交并触发后续动作。

项目中的页面路由映射为导出项目的稳定路径。默认优先验证 hash 路由的静态部署，再提供需要服务器回退配置的路径路由。

导出模板包含相同的数据与动作运行时。前端可见配置允许导出；需要保密的凭据通过目标应用的服务端代理提供，不写入项目资源或前端模板。

## 9. 时间轴与高级效果

时间轴数据由片段、轨道、目标节点、属性、关键帧和时间组成。悬停、点击、入场和滚动触发可启动或驱动片段。

统一时钟提供 `play / pause / seek`。DOM 轨道映射为 Web Animations API；Three.js 场景、模型动画与 Shader uniforms 从同一时间取值。基础布局变换与动画变换使用独立层，避免拖动覆盖动画。

通过滚动驱动的动画定义明确的滚动范围与进度映射，预览和代码导出复用规则。时间轴显示多个组件的关系，允许关键帧移动、修改缓动及片段起止时间。

外部效果逐项适配为注册组件，并随模板输出需要的运行时、模型、纹理、Shader 与依赖。复制视觉参考的结果通过同一视角、时间点和参数进行比较。

## 10. 三条导出路径

### 10.1 可编辑项目包

ZIP 包含 manifest、项目 JSON 和资源文件。导入时先检查结构、版本与资源，再执行迁移并生成新项目；对损坏包提供可定位的错误。

### 10.2 React 项目

代码由 Schema 和注册表生成组件树、样式、路由、数据源、事件和时间轴。共享运行时随模板生成，导出的项目可独立构建与运行。

```text
exported-project/
  package.json
  index.html
  tsconfig.json
  vite.config.ts
  src/
    main.tsx
    App.tsx
    pages/
    components/
    generated/
    runtime/
    styles/
  public/assets/
  design/project.json
  README.md
```

用户内容按 React 文本、字符串字面量和受支持属性规则编码。生成器检查缺失组件、资源、依赖与重复路由。将支持的组件版本及依赖清单与生成模板一并固定。

验收必须在独立目录安装、构建并运行导出包，检查浏览器控制台、资源路径与关键交互。

### 10.3 图片、长图和 PDF

1. 固定项目 revision、断点、接口数据快照、字体与资源。
2. 在预览渲染器中等待组件、图片、字体和 GPU 场景就绪。
3. 将动画、滚动状态和 Shader 时间定位到用户指定位置。
4. 由效果适配器捕获 Canvas / WebGL 帧，再与 DOM 页面合成。
5. 按任务生成各页面 PNG；按页序拼接长图或排入 PDF。
6. 输出文件清单与失败原因，允许重试失败页面。

html-to-image 用于 DOM 捕获的可行性需要先验证。WebGL 帧捕获、跨域资源、长页分块和 PDF 分页分别验证。静态图不能展示动画过程，代码包保留完整动画。

## 11. 关键验证

| 风险 | 验证方式 |
| --- | --- |
| 编辑与导出排版偏差 | 同 Schema、同视口、同字体、同数据和同时间对照画布与独立模板 |
| 混合布局拖动错误 | 在缩放及滚动下跨自由、Flex、Grid 容器移动并撤销 |
| 时间轴和 Shader 不同步 | seek 到多个指定时间，比较 DOM、模型和 Shader 状态 |
| WebGL 或长页截图缺失 | 捕获包含透明 3D 画布、外部字体及长内容的页面 |
| 项目资源遗失 | 重新启动、导入项目包并在新目录运行导出模板 |
| 保存竞争或中断 | 连续修改、切换项目、模拟写入失败，确认 revision 与恢复 |

阶段测试围绕上述真实风险编写。文案与普通可逆样式调整使用检查和预览验证。


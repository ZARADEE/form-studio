<p align="center">
  <img src="desktop/icon.png" width="84" alt="形构标志">
</p>

<h1 align="center">形构 · FORM Studio</h1>

<p align="center">
  在画布上设计组件，拼成多页网站，导出可以继续开发的 React 工程。
</p>

<p align="center">
  <a href="https://github.com/ZARADEE/form-studio/releases/download/v0.5.0/Form-Studio-Portable-0.5.0-x64.exe"><strong>下载 Windows 便携版</strong></a>
  · <a href="https://github.com/ZARADEE/form-studio/releases/download/v0.5.0/Form-Studio-Setup-0.5.0-x64.exe">下载安装版</a>
  · <a href="https://github.com/ZARADEE/form-studio/releases/download/v0.5.0/Catalog.form.zip">体验六页示例</a>
  · <a href="https://github.com/ZARADEE/form-studio/releases/tag/v0.5.0">版本说明</a>
</p>

![形构项目编辑器。左侧是可嵌套的图层树，中间选中了山居图鉴的主标题卡片，右侧可调尺寸、布局和外观。](docs/previews/ridge.webp)

形构是一款本地优先的可视化前端设计工具，支持浏览器与 Windows 桌面。你可以单独做好一张卡片，再把它拖进不同页面。每次插入都会生成一份独立副本，之后修改素材库中的设计，已经排好的页面会保持原样。

## 第一次使用

| 启动方式 | 操作 |
| --- | --- |
| Windows 一键启动源码 | 安装 [Node.js](https://nodejs.org/) 22.12 或更高版本（含 npm），[下载源码 ZIP](https://github.com/ZARADEE/form-studio/archive/refs/heads/main.zip) 并解压，双击根目录的 [一键启动.cmd](一键启动.cmd)。首次运行需联网安装依赖并下载 Electron，以后会复用依赖，按当前源码重新构建。 |
| Windows x64 成品 | 直接运行便携版或安装到指定目录，无需 Node.js。两个版本均未签名。 |
| 浏览器 | 在 Windows 项目目录运行 `.\一键启动.cmd web`，其他系统可[从源码启动网页端](#本地开发)。 |

1. **打开工作台**。按上表选择一种方式，启动后进入「项目库」。
2. **导入示例**。下载 [Ridge.form.zip](https://github.com/ZARADEE/form-studio/releases/download/v0.4.0/Ridge.form.zip)，在「项目库 → 导入项目」中直接选择 ZIP，无需解压。以后双击项目卡片即可继续。
3. **动手改一处**。双击标题改字，选中右侧卡片的空白处拖动蓝色手柄。选中「查看建筑」按钮，在「外观 → 悬停」里换一个颜色，点击「预览」试试效果和页面跳转。
4. **保存与导出**。选中主标题卡片，点「存为组件」，就能在其他项目中复用。点击右上角「导出」生成效果图、可编辑项目包或 React 工程。

> 项目与素材自动保存在当前浏览器或桌面客户端的本地数据库中。两端的工作空间相互独立。换电脑、清理浏览器数据或迁移工作空间之前，请导出 `.form.zip` 备份。个人素材可单独导出为 JSON。

## 180 项内置素材

![素材库的分类、搜索、点阵天气和商品卡片](docs/previews/catalog-collection.webp)

| 类型 | 数量 | 可以用来做什么 |
| --- | ---: | --- |
| 组件 | 95 | 插入图表、导航、商品卡、待办清单、表单、通知或按钮，再逐层编辑 |
| 布局 | 19 | 从首屏、运营看板、商店、杂志或帮助中心开始，预览不同断点 |
| 样式 | 66 | 为选中的图层替换配色、渐变、图案、投影、字体或悬停效果 |

试试搜索「表单 配送」，点开预览选择配送方式。再点击「编辑素材」，选中下拉框，在右侧逐行改选项。展开「外观 → 样式库」即可试用新增的 64 款样式。点击星标可以在本机收藏。

[导入六页示例](https://github.com/ZARADEE/form-studio/releases/download/v0.5.0/Catalog.form.zip) · [查看六页 PNG](https://github.com/ZARADEE/form-studio/releases/download/v0.5.0/Catalog-pages.zip) · [下载导出的 React 工程](https://github.com/ZARADEE/form-studio/releases/download/v0.5.0/Catalog-react.zip) · [浏览素材索引](docs/09-catalog.md)

<details>
<summary>查看六页效果图、纹理预设与输入控件编辑</summary>

![六页示例，包括旅行首屏、数据看板、日程、商店、杂志和帮助中心](docs/previews/catalog-pages.webp)

![纹理样式](docs/previews/catalog-textures.webp)

![在属性面板中修改控件和尝试渐变](docs/previews/catalog-editor.webp)

</details>

## 组件工坊

![图文卡片设计。可以分别选中图片、标题、副标题和详情按钮，拖动蓝色手柄调整边界。](docs/previews/workshop.webp)

从左侧「组件工坊」进入，选择空白组件、图文卡片、按钮、文字、横向布局或样式预设。工坊单独保留一个草稿，不占项目名额。

| 想做什么 | 操作 |
| --- | --- |
| 组合与拆分 | 在桌面断点的同一自由容器中按住 Shift 多选，按 Ctrl + G 组合，Ctrl + Shift + G 拆分 |
| 精调布局 | 方向键微移，按住 Shift 加速。拖动属性的数字标签可连续调值 |
| 管理层叠 | 拖动图层调整顺序或嵌套，使用工具栏置顶、置底、对齐和锁定 |
| 自动排版 | 选择 Flex 九宫格对齐或 Grid 列数。子元素可切换自由移动，再恢复排版 |
| 调整外观 | 设置填充与渐变、描边、圆角、透明度、阴影、字体和悬停过渡 |
| 跨项目复用 | 保存组件、布局或样式。插入新项目后，重新指定页面跳转目标 |

<details>
<summary><strong>查看素材库与网页内部编辑</strong></summary>

![素材库中的设计预览与编辑入口](docs/previews/materials.webp)

布局中还包含 5 个离线交互网页。可批量导入独立 HTML、带有本地资源的 ZIP 以及形构素材 JSON。

![在植物登录页中选中按钮，调整偏移、尺寸、文字和颜色](docs/previews/web-edit.webp)

在 Botanical 等交互网页中选择「编辑网页内部」，单击元素修改位置、尺寸和外观，按住 Alt 单击可选择父层。纯文字和文字按钮可以提取为独立原生组件。提取结果保留外观，原网页的脚本和事件留在原网页内。

交互网页在隔离环境中运行。只导入可信来源的文件。依赖在线服务或外部资源的网页需要先做离线适配。Canvas 和 WebGL 内容按整体编辑，动态重建的 DOM 元素可能无法稳定定位。

</details>

## 导出与交接

| 交付物 | 用途 | 山居图鉴示例 |
| --- | --- | --- |
| `.form.zip` | 在形构里继续编辑，保留全部页面、设计数据和内嵌图片 | [下载项目包](https://github.com/ZARADEE/form-studio/releases/download/v0.4.0/Ridge.form.zip) |
| React + TypeScript ZIP | 交给开发者继续开发，包含 Vite 配置、渲染器、设计数据和资源 | [下载工程](https://github.com/ZARADEE/form-studio/releases/download/v0.4.0/Ridge-react.zip) |
| PNG、长图、PDF | 导出当前页、全部页面图片、按顺序拼接的长图或多页 PDF | [下载两页 PNG](https://github.com/ZARADEE/form-studio/releases/download/v0.4.0/Ridge-pages.zip) |

解压导出的 React 工程后，在工程目录执行 `npm install` 和 `npm run dev`。生产构建使用 `npm run build`。页面使用 Hash 路由，设计数据保存在 `design/project.json`。编辑器和导出工程共用 React 渲染器。

## 本地开发

桌面端和一键启动脚本使用 Node.js 22.12+ 和 npm。仅手动启动网页端时也可使用 Node.js 20.19+ 的 20.x 版本。已在 Windows 上用 Node.js 22.16.0 验证。

在 Windows 的项目根目录运行 `.\一键启动.cmd web` 会自动打开浏览器。使用期间保持终端开启，按 Ctrl+C 停止服务。

```sh
git clone https://github.com/ZARADEE/form-studio.git
cd form-studio
npm ci
npm run dev
```

打开 [http://127.0.0.1:5173](http://127.0.0.1:5173)。网页端构建产物位于 `dist/`。Windows 客户端使用 Electron，安装包和便携版输出到 `release/`。

| 命令 | 用途 |
| --- | --- |
| `npm test` | 验证项目结构、素材复用、分组、断点和导出 |
| `npm run build` | TypeScript 检查与网页生产构建 |
| `npm run desktop:dev` | 构建并启动桌面客户端 |
| `npm run desktop:build` | 在 Windows 上生成 x64 安装版和便携版 |
| `npm run build:adapter` | 修改网页内部选取器或捕获脚本后重新生成内嵌运行时 |

<details>
<summary><strong>运行端到端验收</strong></summary>

网页端验收会使用 5173 和 5174 端口，在独立目录构建导出的 React 模板并对照图片。可以通过 `PLAYWRIGHT_CHROMIUM_EXECUTABLE` 指定已有浏览器。

```sh
npx playwright install chromium
npm run verify:m1
npm run verify:catalog
```

素材库验收会生成并检查六页示例及其 PNG 和 React 导出，文件位于 `release/examples/`。Windows 打包验收使用独立的测试配置，输出位于 `.local/desktop/`。先生成双页测试项目，再运行两组测试。

```sh
npx tsx scripts/example-design.ts
npm run desktop:build
node scripts/verify-desktop.mjs --packaged
node scripts/verify-desktop.mjs --workshop --packaged
```

</details>

## 代码与文档

| 目录 | 内容 |
| --- | --- |
| `src/features/` | 项目库、素材库、组件工坊、画布和属性面板 |
| `src/core/` | 项目模型、图层命令、素材注册、渲染、效果图和代码导出 |
| `src/app/` | 编辑状态、撤销重做和自动保存 |
| `desktop/` | Electron 主进程、预加载桥接和文件操作 |
| `scripts/` 与 `tests/` | 资源适配、示例生成、端到端验收与单元测试 |

[组件工坊操作说明](docs/08-component-workshop.md) · [桌面版使用说明](docs/06-desktop-release.md) · [产品目标](docs/01-product.md) · [技术架构](docs/02-architecture.md) · [开发路线](docs/03-roadmap.md) · [素材来源记录](docs/07-material-provenance.md)

## 当前版本范围

v0.5.0 支持多页面跳转、悬停、浮动动画和 Shader 时间定位。预览与导出的 React 工程均可操作输入控件。含新控件的项目和素材需使用 0.5 或更新版本打开。图表数值、计时器、交易和 AI 卡片使用示例内容。HTTP 数据绑定、真实表单提交及完整的多组件关键帧编排仍在规划中。登录、对话等内置网页提供本地交互演示。

依赖声明见 [Three.js](src/assets/materials/THREE-LICENSE.txt) 和 [Tailwind CSS](src/assets/materials/TAILWIND-LICENSE.txt)。

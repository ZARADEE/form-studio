# 参考资料与阅读记录

记录日期：2026-12-20。

## 1. OwnAI 研究范围

- 站点入口：https://ownai.icu/frontend-prompts。
- 用户指定视觉参考：https://ownai.icu/prompts/2091032033415962625。
- 用户已在当前 Edge 中使用 GitHub 登录。
- 用户要求完整阅读当前账号可访问的全站全部视频。

## 2. 初次调研记录（历史快照）

| 对象 | 已执行 | 状态 |
| --- | --- | --- |
| 站点公开入口 | 读取公开页面结构与分类描述 | 已读 |
| 当前登录浏览器 | 通过 Windows UI Automation 读取当前页面的目录文字 | 已读文字，未取得完整站点清单 |
| 指定 Bento Grid Stats 条目 | 读取公开详情和公开封面图片 | 已读封面；未完成视频分析 |
| 全站视频 | 尚未取得可逐条完整播放、读取时间与记录覆盖的访问方式 | 完整阅读已完成 0 条；总量未知 |
| 素材导入 | 尚未执行 | 已导入 0 条 |

在本次可读取的登录页文字中出现了“Bento 网格”“作品集”等分类、“图标墙”“三列图标网格”“Pitwall”“Alpine Tower Ride”等条目；部分条目显示“下载源码”，部分显示“复制提示词”或“开通会员解锁”。这些信息只证明相应文字当时可见，不能据此判定所有视频或源码的可访问性。

页面公开封面呈现炭黑背景、灰白矩形卡片、三列错落网格、数字与短文案、少量图片。该结果用于项目库的配色、边界与排布参考。封面没有提供项目管理的交互规范。

本地 `.research/` 仅保存调查临时文件，已加入忽略列表。

## 3. 浏览器能力与下一步

2026-12-20 已通过 Windows 辅助功能与原生控件使用当前登录的 Edge，成功读取详情、完整提示词、源码 ZIP 和预览视频。Pitwall 视频的 420 帧已全部解码并查看，站点素材已进入内置库。当前记录见 [素材来源与阅读记录](07-material-provenance.md)。

0.3 已通过内置浏览器读取免费筛选下的全部 587 个标题，见 [免费素材清单](ownai-free.csv)。后续逐项核对详情链接与视频覆盖。下载过程中需要区分源码和视频的原生保存弹窗，核对文件签名与可解码性后计入完成量。

## 4. 全站覆盖规则

1. 枚举分类、分页或加载更多入口，记录入口与结束条件。
2. 以资源 ID 去重，记录可访问、无视频、需额外权限、加载失败和待核实等状态。
3. 逐条检查账号实际可访问内容，并记录其中每一段视频。站点页面数量不等于视频数量。
4. 视频分析覆盖从起点到终点的完整播放时长；记录视觉变化、交互、滚动、循环与声音信息（存在时）。
5. 静态封面、抽样帧、字幕或一次播放器截图只记录为相应部分分析。抽帧可帮助定位与复核，不能单独满足用户的完整阅读要求。
6. 记录网络失败、播放错误、缺失区间及重试结果；未完成条目保持未完成。
7. 站点清单、账号可访问视频清单与完成记录逐项对应后，才能声明全量完成。

## 5. 每条资源的记录字段

```text
resourceId / title / pageUrl / category / tags
observedAt / accountAccessStatus / sourceAccessStatus
videoId / duration / coveredIntervals / reviewStatus / failureReason
layout / componentTree / editableProperties / states
triggers / animationSequence / timeline / responsiveBehavior
scene / camera / lighting / shaderParameters / resourceDependencies
sourceOrigin / licenseOrPermission / attribution
integrationType / implementationNotes / acceptanceSample
```

源码的实际开放范围与复用条件按条目记录。用户可访问页面本身不代表该资源采用开源许可证；将原始源码和资源纳入模板前需要有具体的复用依据。

## 6. 素材适配方式

| 方式 | 适合的资源 | 平台中的结果 |
| --- | --- | --- |
| 原生节点重建 | 文本、卡片、表单、布局区块 | 尺寸、布局、样式、交互可由通用面板编辑 |
| 注册组件适配 | 动画组件、复杂交互组件 | 保留组件运行时，开放明确的属性和事件 |
| 3D / Shader 适配 | 模型、粒子、GLSL 与场景 | 暴露参数、接入统一时钟、资源与捕获接口 |

每条素材说明实际可编辑的层级。只有视频而没有可复用源码的条目，需要独立实现与视觉对照。

## 7. 技术来源

以下官方文档与项目页面已在本轮读取，用于核对能力边界。具体版本在安装时另行固定。

- [React 官方入门](https://react.dev/learn)：组件与应用运行基础。
- [Vite 官方指南](https://vite.dev/guide/)：开发、构建与 React TypeScript 模板。
- [GrapesJS 文档](https://grapesjs.com/docs/)：组件、区块、样式、页面和存储体系。
- [Craft.js 概览](https://craft.js.org/docs/overview/)：React 编辑器底层与状态序列化；完整代码生成仍需设计。
- [Moveable](https://github.com/daybrush/moveable)：拖动、尺寸调整、组合和吸附。
- [dnd-kit](https://github.com/clauderic/dnd-kit)：结构拖放与排序候选。
- [Zustand](https://github.com/pmndrs/zustand)：React 状态管理。
- [Zod](https://github.com/colinhacks/zod)：结构校验和 TypeScript 类型推导。
- [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) 与 [Dexie](https://dexie.org/docs)：本地结构化数据、Blob 和事务。
- [Web Animations API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Animations_API)：DOM 动画时间与控制。
- [React Three Fiber](https://r3f.docs.pmnd.rs/getting-started/introduction) 与 [Three.js](https://threejs.org/docs/)：React 场景、模型动画和 Shader 基础。
- [WebGL readPixels](https://developer.mozilla.org/en-US/docs/Web/API/WebGLRenderingContext/readPixels)：帧像素读取，供捕获适配验证。
- [html-to-image](https://github.com/bubkoo/html-to-image)：DOM 图片转换候选。
- [JSZip](https://github.com/Stuk/jszip)：项目和资源打包候选。
- [Playwright 截图对照](https://playwright.dev/docs/test-snapshots)：同环境下的渲染对照。


# 形构素材库 · 0.5

从项目库进入「素材库」。屏幕上方按类型筛选，下一行的下拉菜单列出所有细分分类。可以同时输入多个关键词，如「表单 配送」「图表 点阵」。用星标收藏常用素材，收藏记录保存在当前设备。

## 180 项内置设计

| 类型 | 数量 | 内容 |
| --- | ---: | --- |
| 组件 | 95 | 原有 5 项，新增 10 个独立输入控件，以及数据图表、日程效率、电商交易、内容媒体、表单输入、个人社交、导航菜单、状态反馈、营销推广、操作按钮各 8 项 |
| 布局 | 19 | 原有 9 项，新增 4 个首屏、5 套多栏面板和 1 个网站页脚 |
| 样式 | 66 | 原有 2 项，新增界面配色、线性渐变、网格光晕、纹理图案、悬停按钮、状态标签、边框阴影、字体排印各 8 项 |

### 在已有项目使用

1. 在编辑器左侧「素材」中搜索或选细分分类。眼睛图标可以在插入前放大预览。
2. 拖入组件或布局，双击文字修改文案。用「图层」选择容器内部元素，在右侧调整外观或替换图片。每次插入会创建独立副本。
3. 选中图层再点击样式，或展开右侧「外观 → 样式库」。后者提供 64 款新预设，可直接应用到当前断点，或切换到悬停状态单独设置。桌面常态下带悬停参数的预设会替换原悬停样式。按 Ctrl + Z 撤销。
4. 需要复用时选择「存为组件」，也可以从素材库卡片点击「编辑素材」进入组件工坊，保存个人版本。

### 试用输入控件

搜索「配送偏好」，选「新建项目」。在画布点击下拉框，在属性面板中逐行填写选项。预览可选择配送方式、日期和勾选项。单行文字、搜索、邮箱、数字、日期、多行文字、下拉、复选、滑块和开关都可独立插入。项目包保留控件设置，React 工程也保留可操作的原生控件。0.4 客户端无法打开使用新输入控件的设计。

预览中键入的值只用于当前页面试用。数据、图表、播放器、计时器、订单、支付和 AI 等卡片是界面设计示例。数值与图形分别编辑，按钮需要在「点击行为」中绑定页面或网址。此版本没有连接实际交易、媒体、邮件或表单提交服务。

## 设计参考

下列项目参考了 OwnAI 公开详情中的设计主题，表格列出直接对应项。原生布局中复用组件时会同时保留子组件的来源。代码与插图存放在 `src/core/registry/catalog/`。图片为本地生成的 SVG，可在设计中替换。外部链接仅用于了解设计参考，运行不需要访问这些页面。

| OwnAI 公开条目 | 形构设计 |
| --- | --- |
| [Pendant Lamp](https://ownai.icu/prompts/2136498217330167809) | 吊灯商品卡、灯具商店首屏 |
| [Coffee Spiral](https://ownai.icu/prompts/2136497424753512450) | 咖啡选购 |
| [WebGL Bayer 边框光束 AI 提示词卡片](https://ownai.icu/prompts/2136481576663928834) | 光束提示词框 |
| [点阵云粒暗黑极简天气微件](https://ownai.icu/prompts/2136481243065765890) | 点阵天气 |
| [像素点阵抖动面积趋势图组](https://ownai.icu/prompts/2136481123330969602) | 像素流量 |
| [可展开倒计时暂停撤销通知胶囊](https://ownai.icu/prompts/2132836303051993090) | 撤销通知胶囊 |
| [长按粒子蓄力专注日程提交器](https://ownai.icu/prompts/2132836184256720897) | 专注计时面板 |
| [高密度 SaaS 竞品排行分析数据表](https://ownai.icu/prompts/2132834773645176833) | 产品排行榜 |
| [Video Studio](https://ownai.icu/prompts/2128373724904689666) | 影像作品 |
| [Sportswear Store](https://ownai.icu/prompts/2128372864661327874) | 尺码选择组 |
| [Freight Globe](https://ownai.icu/prompts/2128372252427161601) | 包裹追踪 |
| [Smart Home](https://ownai.icu/prompts/2128371868224720897) | 室内温控 |
| [Coastal Cards](https://ownai.icu/prompts/2128371668148031489) | 海岸旅行志、旅行专题首屏 |
| [Pancake Café](https://ownai.icu/prompts/2128348984613801986) | 咖啡馆菜单 |
| [Trend Carousel](https://ownai.icu/prompts/2121618457512951809) | 设计趋势图集 |
| [Album Flow](https://ownai.icu/prompts/2121618383600926722) | 唱片封套 |
| [Venture Fund](https://ownai.icu/prompts/2121617828379934722) | 基金品牌首页 |
| [ZENTRADE FAQ](https://ownai.icu/prompts/2117450188560330753) | 常见问答组 |
| [Vantix Footer](https://ownai.icu/prompts/2117450165244194817) | 钴蓝网站页脚 |
| [Vertex3D Login](https://ownai.icu/prompts/2117449967700865025) | 邮箱注册 |
| [Elo One Results](https://ownai.icu/prompts/2117449868023230466) | 案例成效 |
| [Iris Assistant](https://ownai.icu/prompts/2117449652939321346) | 对话输入条 |
| [VeilGuard CTA](https://ownai.icu/prompts/2117449631359627266) | 免费试用横幅 |
| [Mars Trips](https://ownai.icu/prompts/2117448097393602562) | 火星旅行首屏 |

组件分组和使用场景也参考了 [shadcn/ui Blocks](https://ui.shadcn.com/blocks)、[Ant Design](https://ant.design/components/overview-cn/)、[daisyUI](https://daisyui.com/components/)、[HeroUI](https://heroui.com/en/docs/react/components) 和 [Flowbite Cards](https://flowbite.com/docs/components/card/)。配色、层级与纹理的参考包括 [Radix Colors](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale)、[CSS Pattern](https://css-pattern.com/) 和 [WebGradients](https://webgradients.com/)。形构直接生成本地节点和样式，无需安装这些界面库。

---
name: 课程知识图谱系统
description: 克制瑞士风格课程工作台
visualWorld: SWISS-INTERNATIONAL-2026
colors:
  primary: "#1e3a5f"
  background: "#f5f2eb"
  paper: "#faf8f4"
  foreground: "#1a1a1a"
  success: "#3d7a5c"
typography:
  fontFamily: 'Inter, "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif'
  largeTitle: "clamp(30px, 2.4vw, 36px)"
  compactTitle: "13px"
rounded:
  compact: "4px"
  control: "8px"
  button: "10px"
  panel: "10px"
  floating: "12px"
  large: "14px"
  pill: "999px"
breakpoints:
  mobile: "767px"
  sidebarDrawer: "1023px"
---

# Design System: 课程知识图谱系统

## Creative North Star

**Swiss International Style：信息优先、结构清晰、克制而有秩序。**

系统使用暖奶油底色、纸张表面、低饱和海军蓝和 4px 间距网格建立层级。材质由实色、细边框和低对比度阴影表达，不使用玻璃、环境光或品牌渐变制造层级。

当前只实现 Light 模式，不假定暗色模式已经存在。

## Product Rules

- 界面语言为中文。
- 所有课程数据与操作必须保持课程隔离。
- AI 只生成候选；知识点和关系必须人工审核通过后，才能进入正式图谱。
- 页面首先呈现当前课程、当前任务和下一步操作，不平均分配视觉权重。
- 禁止 Card 套 Card、无意义容器和黑色强边框。

## Color

- **Ink `#1a1a1a`**：标题、正文和高优先级数据。
- **Navy `#1e3a5f`**：主操作、当前步骤和知识关系。
- **Cream `#f5f2eb`**：页面背景。
- **Paper `#faf8f4`**：卡片、侧栏和工作区表面。
- **Sand `#d8d3c8`**：边界和分隔线。
- **Green / Amber / Red**：只用于真实状态，不替代主色。

所有颜色令牌由 `frontend/src/style.css` 的单一 `:root` 管理；组件通过语义令牌或现有 `--kg-*` 兼容别名取色。

## Shape and Spacing

- 页面主容器：16px；普通面板和卡片：10px。
- 普通控件：8px；按钮：10px；浮层：12px；Badge / Tag：999px。
- 头像、节点点位等语义图标保持正圆。
- 所有间距优先使用 4px 网格。
- 支持 `corner-shape: squircle` 时保留原生连续曲线；其他浏览器由共享指令降级。
- 复用控件必须走共享 shadcn-vue / AppButton / AppCardLink 体系。

## Typography

- 字体：`Inter`, `Noto Sans SC`, `Microsoft YaHei`, `system-ui`。
- 页面保留一个语义 `h1` Large Title；顶部紧凑标题是视觉副本并 `aria-hidden`。
- 字号使用 10 / 12 / 14 / 16 / 20 / 24 / 30 / 36px。
- 字重使用 450 / 580 / 680；正文行高 1.55，标题行高 1.15。
- 中文正文控制行宽，说明文本不与统计数字争抢权重。

## Surfaces and Elevation

- Header、侧栏和页面背景使用不透明语义表面。
- 卡片使用纸张表面、1px Sand 边框和低对比度阴影。
- 不使用 `backdrop-filter`、内高光、环境 mesh 或渐变品牌按钮。
- 外层工作区承载边界和阴影，内部结构优先使用留白和分隔线。

## Layout and Chrome

- 桌面采用固定侧栏和内容工作区；侧栏为 Paper 表面。
- 小于 1024px 时侧栏进入 Sheet 抽屉，不保留桌面占位。
- 顶部 Chrome 高度 56px，使用左侧导航触发器、页面标题和右侧搜索/通知/头像。
- 搜索框宽度受控，静置、hover、focus 共用同一尺寸和圆角；focus 只增加语义 focus ring，不改变背景或结构。
- 打开搜索不改变页面宽度，不产生二级浮层或独立渐变背景。

## Components

### Buttons and Inputs

- Primary 使用实色 Navy，hover 使用 Mid Navy；按压只允许轻微 `scale(0.98)`。
- Secondary / Outline 使用 Paper 表面和 Sand 边框。
- 输入框使用 White 表面、8px 圆角和统一 focus ring。
- 危险色只用于真实破坏性操作。
- 表格密集操作优先使用明确的图标按钮；可见区域不显示重复文字，但必须保留 `aria-label`，并使用统一 32px 控件尺寸。

### Cards and Workspaces

- 外层工作区只保留一层表面、边框和阴影。
- 课程卡、动态卡和上传资源区域遵循同一 10px 面板圆角。
- 统计项优先共享数据带，不重复堆叠独立厚重卡片。

### Navigation and Tabs

- Active 导航使用浅蓝灰底色和 Navy 文字，不使用左侧蓝色竖线。
- Tabs 使用 8px 控件容器和 6px 选中项，不使用胶囊 Segmented Control。
- 键盘焦点必须清晰，不能只依赖 hover。

### Route Materials

- Dashboard：Paper 工作区、Navy 下一步操作和清晰建设进度。
- 课程管理：暖底色、轻边框课程网格。
- 图谱：Paper 画布、低对比度网格和 Navy 控制条。
- 搜索：稳定的实色搜索命令区与结果列表。
- 审核：状态色仅用于状态行和置信度。

## Motion and Accessibility

- 常规状态切换 120–180ms；不使用 hover 上浮制造层级。
- `prefers-reduced-motion: reduce` 下停止非必要位移和装饰动画。
- `prefers-contrast: more` 下提高 Sand 边界和文本对比度。
- 所有控件保留可见键盘焦点，搜索打开和关闭不造成布局跳动。

## Do / Don’t

### Do

- 使用真实 API 状态、空态、错误态和权限状态。
- 用排版、间距、边界和低对比度阴影表达层级。
- 将复用尺寸、断点、圆角、阴影和动画放入 design token。
- 在 390 / 768 / 1024 / 1440px 验证真实业务路由。

### Don’t

- 不使用黑色硬边框、Card 套 Card、容器套娃或平均权重 KPI 墙。
- 不使用玻璃、环境 mesh、品牌渐变或超大胶囊搜索框。
- 不让打开搜索、Sheet 或 Dialog 导致页面横向偏移。
- 不把 AI 候选表现为正式知识。
- 不宣称尚未实现的暗色模式。

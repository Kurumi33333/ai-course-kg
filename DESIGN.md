---
name: 课程知识图谱系统
description: Light-first Apple Glass 课程工作台
visualWorld: APPLE-GLASS-2026
colors:
  primary: "#007aff"
  indigo: "#5856d6"
  background: "#edf4ff"
  foreground: "#10203b"
  success: "#18a874"
typography:
  fontFamily: 'Inter, "SF Pro Text", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif'
  largeTitle: "clamp(2rem, 2.4vw, 2.5rem)"
  compactTitle: "0.8125rem"
rounded:
  control: "12px"
  panel: "16px"
  canvas: "16px"
  pill: "999px"
breakpoints:
  mobileSidebar: "1024px"
---

# Design System: 课程知识图谱系统

## Creative North Star

**macOS Sequoia + visionOS 课程工作台。**

系统使用透明毛玻璃、连续圆角、蓝紫环境光和精细多层阴影建立层级，同时保持高频业务工作台的信息密度。玻璃是材质，不是颜色遮罩：默认表面必须让后方内容产生可见的 `backdrop-filter` 模糊和饱和度增强。

当前只实现 Light 模式，不假定暗色模式已经存在。

## Product Rules

- 界面语言为中文。
- 所有课程数据与操作必须保持课程隔离。
- AI 只生成候选；知识点和关系必须人工审核通过后，才能进入正式图谱。
- 页面首先呈现当前课程、当前任务和下一步操作，不平均分配视觉权重。
- 禁止 Card 套 Card、无意义容器和黑色强边框。

## Color and Ambient Light

- **Apple Blue `#007AFF`**：主操作、焦点、当前步骤和知识关系。
- **Indigo `#5856D6`**：与 Apple Blue 组成有限的品牌渐变，主要用于主按钮、品牌标记和少量英雄区域。
- **Background `#EDF4FF`**：Light-first 冷蓝底色，承载多层 ambient mesh。
- **Foreground `#10203B`**：主标题、数据和高优先级正文。
- **Success `#18A874`**：审核通过、可用和完成状态，不替代默认主色。

环境背景可使用低不透明度蓝、靛和紫色径向渐变。大面积渐变只能承担环境光或重点区域，不得覆盖正文可读性。

## Glass Material

共享玻璃令牌由 `frontend/src/style.css` 管理：

- 柔和玻璃：`rgba(255, 255, 255, 0.48-0.58)`。
- 强玻璃：`rgba(255, 255, 255, 0.68-0.74)`。
- 标准模糊：`blur(28px) saturate(180%)`。
- 重模糊：`blur(44px)`，只用于浮层和认证卡。
- 边界使用半透明白色高光与柔和蓝灰线，不使用黑色硬边框。
- 内高光使用上下两条低透明度 inset highlight，表达玻璃厚度。

页面滚动遮罩使用纯 `backdrop-filter`，不以实色渐变伪装毛玻璃。遮罩在首个滚动帧激活，顶部 UI 同步降低透明度，避免延迟割裂。

## Elevation

深度由三层阴影共同表达：

1. **Ambient**：大范围、低不透明度环境阴影。
2. **Drop**：中等范围投影，表达悬浮高度。
3. **Contact**：紧贴表面的接触阴影，固定边缘。

卡片 hover 可轻微上浮并增强阴影。表格行、资源行和导航项只使用轻量光晕，不能都变成独立厚重卡片。

## Shape

- 图标底板与紧凑控件：10px；不使用默认圆形图标底板。
- 普通输入、选择器和搜索框：12px；按钮：10px。
- 页面主容器与任务面板：16px。
- Badge / Tag 使用 999px 胶囊；头像、步骤点等语义圆形保持正圆。
- 图标按钮遵循 10px 圆角，不使用默认圆形底板。

支持 `corner-shape: squircle` 时使用原生连续曲线；其余浏览器由 `figma-squircle` 指令降级。可复用控件必须走共享 shadcn-vue / AppButton / AppCardLink 体系。

## Typography and Hierarchy

- 页面保留一个语义 `h1` Large Title，使用紧凑字距和 750 左右字重。
- Large Title 越过顶部 Chrome 后，中央显示同名紧凑标题；紧凑标题为视觉副本并 `aria-hidden`。
- 分区标题、正文、元数据依次降低字号、字重与对比度。
- 中文正文控制行宽，说明文本不与统计数字争抢权重。

## Layout and Chrome

- 桌面采用固定侧栏和内容工作区；侧栏使用 Finder 式 vibrancy glass。
- 小于 1024px 时侧栏进入 Sheet 抽屉，不保留桌面占位；左上角 SidebarTrigger 显示。
- 顶部 Chrome 使用左侧侧栏开关、中央紧凑标题、右侧搜索/通知/头像三段布局。
- 搜索打开后直接进入同位置输入状态，不弹出二级搜索界面，不改变页面宽度。
- 页面和内部滚动容器都使用透明轨道、单一圆角滑块，无箭头按钮或异色轨道。

## Components

### Buttons and Inputs

- Primary 使用 Apple Blue 到 Indigo 的克制渐变、白色文字和多层悬浮阴影。
- Secondary 使用半透明玻璃或中性表面。
- 输入框使用连续圆角、轻内阴影和蓝色焦点光晕。
- 危险色只用于真实破坏性操作。

### Cards and Workspaces

- 外层工作区拥有玻璃材质、边界和阴影。
- 内部分区优先用留白、透明背景和渐隐分隔线；禁止内外同时拥有完整玻璃边界与阴影。
- 课程条目和可点击对象可以是悬浮卡；统计项优先共享数据带。

### Navigation and Tabs

- Active 导航使用浅蓝光晕和左侧发光指示线。
- Tabs 使用 Apple Segmented Control；选中底板通过 `motion-v` spring 横向移动。
- 键盘焦点必须清晰，不能只依赖 hover。

### Route Materials

- Dashboard：大型课程玻璃面板、渐变主操作、建设进度与动态区。
- 课程管理：Featured 课程英雄卡与轻量课程网格。
- 图谱：环境网格画布、玻璃控制条和详情侧栏。
- 搜索：Spotlight 风格主搜索与玻璃结果区。
- 审核：状态行、渐变置信度、单层列表与详情结构。
- 学习路径：连线动画和步骤玻璃条目。
- 节点详情：按概念、算法、模型、应用、章节切换英雄渐变。
- 个人中心：只由外层账户面板承载玻璃，内部设置区使用分隔线。

## Motion

- 交互使用 `motion-v` spring，令牌包含 `bounce`、`elastic`、`float`。
- 页面进入使用轻微位移、透明度和模糊；卡片 hover 上浮约 5px。
- 常规状态切换约 180ms，无弹跳的顶部标题使用 tween。
- `prefers-reduced-motion: reduce` 下停止环境光、连线、弹簧和位移动画，只保留必要的即时状态变化。

## Transparency Fallback

`prefers-reduced-transparency: reduce` 或不支持 `backdrop-filter` 时：

- 所有玻璃面板改用不透明语义背景。
- 禁用 `backdrop-filter` 与 `-webkit-backdrop-filter`。
- Top Edge Blur 改为语义背景渐隐。
- 认证 Story 使用实色主色，文字对比度保持可读。

## Do / Don’t

### Do

- 使用真实 API 状态、空态、错误态和权限状态。
- 用玻璃材质和阴影表达层级，用排版表达信息优先级。
- 将复用尺寸、断点、圆角、阴影、模糊和动画放入 design token。
- 在 390 / 768 / 1024 / 1440px 验证真实业务路由。

### Don’t

- 不使用黑色强边框、卡片汤、容器套娃或平均权重 KPI 墙。
- 不使用颜色遮罩冒充毛玻璃。
- 不让打开搜索、抽屉、Dialog 或 Sheet 导致页面横向偏移。
- 不把 AI 候选表现为正式知识。
- 不宣称未实现的暗色模式。

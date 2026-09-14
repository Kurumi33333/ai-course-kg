---
name: 课程知识图谱系统
description: shadcn-vue 官方默认黑白（Neutral / Zinc）极简课程工作台
visualWorld: SHADCN-NEUTRAL-ZINC
colors:
  primary: "#18181b"
  primaryForeground: "#fafafa"
  background: "#ffffff"
  foreground: "#09090b"
  card: "#ffffff"
  cardForeground: "#09090b"
  secondary: "#f4f4f5"
  secondaryForeground: "#18181b"
  muted: "#f4f4f5"
  mutedForeground: "#71717a"
  accent: "#f4f4f5"
  accentForeground: "#18181b"
  destructive: "#ef4444"
  destructiveForeground: "#fafafa"
  border: "#e4e4e7"
  input: "#e4e4e7"
  ring: "#18181b"
  sidebar: "#fafafa"
  success: "#10b981"
  warning: "#f59e0b"
typography:
  fontFamily: 'Inter, "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif'
  overline: "10px"
  caption: "12px"
  label: "12px"
  bodySmall: "13px"
  body: "14px"
  titleSmall: "16px"
  sectionTitle: "18px"
  title: "20px"
  heading: "24px"
  pageTitle: "36px"
  workspaceTitle: "40px"
rounded:
  compact: "8px"
  small: "10px"
  control: "12px"
  button: "12px"
  panel: "16px"
  floating: "20px"
  large: "24px"
  pill: "9999px"
breakpoints:
  mobile: "767px"
  sidebarDrawer: "1023px"
---

# Design System: 课程知识图谱系统

## Creative North Star

**shadcn-vue Neutral / Zinc 规范：纯粹、极简、高质感黑白灰与精细排版。**

系统全面收口至 shadcn-vue 官方默认黑白（Neutral / Zinc）设计体系。以纯白 `#ffffff` 与近黑 `#09090b` 为基调，搭配 Zinc 灰阶 (`#fafafa`, `#f4f4f5`, `#e4e4e7`, `#71717a`, `#18181b`) 构建层级。材质由实色中性表面、细腻 1px 边框（`#e4e4e7`）和克制轻微阴影（`shadow-xs` / `shadow-sm`）表达，彻底移除高饱和度彩晕、重度玻璃拟态及无意义装饰渐变。

Light / Dark 双模式共享同一套工作台结构、密度、字体与圆角 Token；首页先行收敛的视觉语言现已作为全局基础。

## Product Rules

- 界面语言为中文。
- 所有课程数据与操作必须保持课程隔离。
- AI 只生成候选；知识点和关系必须人工审核通过后，才能进入正式图谱。
- 页面首先呈现当前课程、当前任务和下一步操作，不平均分配视觉权重。
- 禁止 Card 套 Card、无意义容器和粗重黑色边框；使用留白与统一 1px 浅灰边框表达边界。

## Color System (Zinc / Neutral)

- **Background `#ffffff`**：全局主页面与主工作区底色。
- **Foreground `#09090b`**：主标题、核心正文及高优先级数据。
- **Card `#ffffff` / Card-Foreground `#09090b`**：卡片与独立工作区表面。
- **Primary `#18181b` / Primary-Foreground `#fafafa`**：主要按钮、强调操作与激活关键路径。
- **Secondary `#f4f4f5` / Secondary-Foreground `#18181b`**：次级按钮、次级背景容器。
- **Muted `#f4f4f5` / Muted-Foreground `#71717a`**：弱化区域、占位提示与辅助说明文字。
- **Accent `#f4f4f5` / Accent-Foreground `#18181b`**：悬浮/选中状态、轻量标签。
- **Destructive `#ef4444` / Destructive-Foreground `#fafafa`**：破坏性操作与错误警示。
- **Border `#e4e4e7` / Input `#e4e4e7`**：全局统一 1px 浅中性分割线与输入控件描边。
- **Ring `#18181b`**：统一无位移清晰 Focus 环。
- **Sidebar `#fafafa` / Sidebar-Foreground `#18181b`**：侧边栏与导航抽屉。
- **Semantic Status Colors**：
  - Success `#10b981` / Soft Surface `#ecfdf5` / Soft Foreground `#065f46`
  - Warning `#f59e0b` / Soft Surface `#fffbeb` / Soft Foreground `#92400e`
  - Danger `#ef4444` / Soft Surface `#fef2f2` / Soft Foreground `#991b1b`
  - Info `#3b82f6` / Soft Surface `#eff6ff` / Soft Foreground `#1e40af`
  - 状态色仅用于真实业务状态反馈（审核状态、任务进度、置信度等），严禁替代主操作色。

## Shape and Spacing

- 默认基准圆角：控件 12px、面板 16px、浮层 20px、外层工作区 24px。
- 全局启用 **CSS 原生连续超椭圆圆角（`corner-shape: squircle`）**，配合 `vSmoothCorner` (Figma Squircle) 算法降级，呈现现代紧凑且高级的曲率。
- 紧凑标签与小型图标容器：8px；
- 按钮、输入框与选择器：12px（统一共享控件 Token，并由原生或 `figma-squircle` 降级实现连续圆角）；
- 普通面板与卡片：16px；
- 浮层、对话框与 Sheet 外露边：20px；
- 外层大工作区与画布外框：24px；图谱 canvas 内部保持 full-bleed；
- Badge / Tag / 头像 / 药丸按钮：`rounded-full` (9999px / `corner-shape: round`)。
- 头像、图标指示点保持正圆。
- 间距严格基于 4px / 8px 律动网格（4, 8, 12, 16, 20, 24, 32, 48px）。
- 工作台基线：Header 48px、Sidebar 240px、导航项 30px；默认按钮 32px、sm 按钮 28px、Input/Select 32px；桌面数据行 36–40px，移动端交互目标至少 40px（推荐 44px）。
- 复用控件全部走共享 shadcn-vue / AppButton / AppCardLink 体系。

## Typography

- 字体栈：`Inter, "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif`；等宽字体：`ui-monospace, "SF Mono", Consolas, monospace`。
- 全局字号角色固定为：overline 10px、caption/label 12px、body-small 13px、body 14px、title-small 16px、section-title 18px、title 20px、heading 24px、page-title 36px、workspace-title 40px。
- 页面正文统一使用 14px；控件文字统一使用 13px；辅助信息不低于 10px，禁止页面内新增任意字号。
- 字重阶梯：400 (Regular), 500 (Medium), 600 (Semibold), 700 (Bold)。
- 标题行高 1.15–1.25，正文行高 1.55，字距微紧（`-0.02em` 至 `-0.04em`）。

## Surfaces and Elevation

- Header、侧栏与主视图均使用实色不透明表面（纯白 `#ffffff` 与极浅灰 `#fafafa`）。
- 卡片采用纯白底、1px `#e4e4e7` 边框及极轻阴影（`shadow-xs`: `0 1px 3px rgba(0, 0, 0, 0.05), 0 1px 2px rgba(0, 0, 0, 0.03)`，`shadow-sm`: `0 2px 5px rgba(0, 0, 0, 0.05), 0 1px 2px rgba(0, 0, 0, 0.02)`）。
- 彻底禁止 `backdrop-filter` 磨砂毛玻璃、高饱和度环境光晕及彩虹渐变。
- 聚焦外层工作区边界清晰度，内部依靠间距、浅灰细分隔线与中性灰阶呈现层次。

## Components Specification

### Buttons and Inputs
- **Primary Button**：实色 `#18181b` 背景、纯白 `#fafafa` 文字，10px 圆角，hover: `#27272a`，按压微缩 `scale(0.985)`。
- **Secondary / Outline Button**：`#ffffff` 或 `#f4f4f5` 表面，1px `#e4e4e7` 边框，10px 圆角，hover: `#e4e4e7` / `#f4f4f5`。
- **Input / Textarea**：纯白表面、10px 圆角、1px `#e4e4e7` 边框，focus 时呈现清晰的 `2px #18181b` 焦点环，无位移与跳动。
- **Status Badges**：克制柔和的浅底深字状态药丸，不使用高饱和度大面积荧光色块。

### Cards and Workspaces
- 单层表面、纯白卡片，统一 1px 边框与极轻微浮起感。
- 数据指标共享中性数据带，避免过度堆叠独立厚重卡片。

## Motion and Animation Standards

- 统一动画曲线：`cubic-bezier(0.16, 1, 0.3, 1)`。
- 统一过渡时长：
  - Instant: `0.08s`
  - Fast (控件/按钮状态/Popover): `0.15s`
  - Normal (抽屉/面板切换/模态): `0.22s`
  - Slow (大型布局重排): `0.30s`
- 按压反馈：统一微缩 `scale(0.985)`。
- 支持 `prefers-reduced-motion: reduce`，在减弱动态偏好下彻底关闭位移与缩放动画。

## Do / Don’t

### Do
- 使用标准 shadcn-vue Neutral / Zinc 语义变量与纯净黑白灰阶梯。
- 依靠精准排版、间距留白、1px 浅中性细线和极轻阴影构建质感。
- 将所有尺寸、圆角、动画及颜色定义统一于单一可信源 `tokens.ts` 与 `style.css`。

### Don’t
- 不使用高饱和度彩晕、环境光、粗黑边框或重度毛玻璃拟态。
- 不使用紫色/蓝绿大渐变作为背景或大按钮。
- 不使用 Card 套 Card 嵌套。
- 不在无真实破坏性场景下滥用警示红色。

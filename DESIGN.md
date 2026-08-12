---
name: 课程知识图谱系统
description: 面向课程建设与学习的克制型桌面工作台
colors:
  primary: "#4f80b2"
  primary-hover: "#3f6e9d"
  success: "#18a874"
  background: "#f2f7fc"
  surface: "#ffffff"
  foreground: "#1f3147"
  muted-foreground: "#5a6f85"
  border: "#d6e2ed"
  soft-surface: "#f1f6fb"
typography:
  headline:
    fontFamily: 'Inter, "SF Pro Text", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif'
    fontSize: "28px"
    fontWeight: 750
    lineHeight: 1.16
    letterSpacing: "-0.03em"
  title:
    fontFamily: 'Inter, "SF Pro Text", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif'
    fontSize: "18px"
    fontWeight: 720
    lineHeight: 1.3
    letterSpacing: "-0.02em"
  body:
    fontFamily: 'Inter, "SF Pro Text", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif'
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: 'Inter, "SF Pro Text", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif'
    fontSize: "11px"
    fontWeight: 600
    lineHeight: 1.4
rounded:
  icon: "14px"
  control: "20px"
  prominent-control: "24px"
  panel: "28px"
  floating: "32px"
spacing:
  control: "10px"
  group: "16px"
  section: "24px"
  page-x: "32px"
components:
  button-primary:
    backgroundColor: "{colors.success}"
    textColor: "{colors.surface}"
    rounded: "{rounded.prominent-control}"
    height: "40px"
  workspace-panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.panel}"
    padding: "20px"
---

# Design System: 课程知识图谱系统

## Overview

**Creative North Star: "课程操作台"**

这是一个高频、可信、中文优先的课程工作台。界面把课程身份、下一步操作、业务流程和真实内容放在装饰之前；视觉重心随任务变化，不平均分给每个模块。

教师侧强调“资料、候选、审核、正式图谱”的可追溯链路，学习者侧强调搜索、知识点和学习路径。两者共享同一壳层、排版和密度，不伪装成营销页或聊天产品。

**Key Characteristics:**

- 紧凑页头，页面只出现一个主标题和一个主要操作。
- 统计使用横向数据带，工作内容使用列表、表格或画布。
- 课程上下文始终明确；AI 结果只作为候选，不用视觉语言暗示自动入图。
- 桌面工作台优先，移动端按阅读顺序折叠且不产生页面横向溢出。

## Colors

冷中性色承担结构，绿色强调可执行动作与已确认状态，蓝色承担信息和知识关系语义。

### Primary

- **柔和工作蓝**：用于知识关系、信息状态、焦点和主要操作；降低饱和度，不用作大面积装饰。
- **确认绿**：用于已确认、通过状态和正式流程节点，不承担默认主按钮。

### Neutral

- **纸面白**：承载表格、画布和主要工作区。
- **冷灰底**：区分应用背景、次级控制和轻量状态区域。
- **墨色正文**：保证中文标题和数据在高密度页面中清晰。

**The Rare Accent Rule.** 强调色只标记动作、状态和关系，不用于大面积装饰。

## Typography

系统使用同一套中性无衬线字体栈，依靠字号、字重和间距建立层级，不使用全大写 eyebrow 或装饰性技术字体。

### Hierarchy

- **Headline**：页面唯一主标题；移动端降为 24px。
- **Title**：工作区、列表和详情分组标题。
- **Body**：说明、证据和帮助文字；正文行宽不超过约 68ch。
- **Label**：元数据、表头和状态说明。

**The One Page Title Rule.** 顶栏只提供当前位置，内容区只保留一个可扫描的页面主标题。

## Layout

认证后页面共享 1180px 内容上限，桌面水平内边距 32px、分组间距 16px、主区段间距 24px。页头、数据带和正文工作区按垂直阅读顺序排列。

列表和表格优先填满主列；只有审核详情、图谱节点详情和学习路径辅助信息需要上下文侧栏。移动端在 767px 以下折叠为单列，表格可在自身容器内滚动，但页面本身不得横向滚动。

**The Work Before Summary Rule.** 统计只作快速定位，不能比当前任务和真实内容更抢眼。

## Elevation & Depth

默认克制。层级主要由背景色、1px 分隔线、留白和蓝灰柔和阴影表达；首页主工作区、流程区和动态区允许使用低扩散、低不透明度的悬浮阴影。浮层和交互反馈使用更高一档的柔和阴影，但不能同时使用重边框和阴影。

**The Flat Workspace Rule.** 表格、资源库、审核队列和画布在静止状态下保持平面。

## Shapes

形状采用 Apple 式连续圆角比例：小图标底板保持 14px，以保留清晰的 squircle；常规输入和按钮使用 20px，大型搜索与主要操作使用 24px 或随高度形成胶囊；独立工作区使用 28px，浮层使用 32px。统计带、流程带和页头分隔仍保持直线，不把每个数据点做成胶囊或卡片。

## Components

### Buttons

- 主要按钮使用柔和工作蓝，文字直接描述动作；确认绿只表达已确认或成功状态。
- 独立文字按钮优先使用接近胶囊的连续圆角；方形图标按钮使用圆形或同高度的大圆角，不使用小圆角矩形。
- 次要按钮使用中性表面或描边；危险动作只在真实破坏性操作中使用红色。
- 所有业务按钮通过共享 Button/AppButton 体系生成，保留加载、禁用和键盘焦点状态。

### Chips

- 只用于状态、角色和紧凑筛选；胶囊形状不承担布局容器职责。

### Cards / Containers

- 课程条目可作为可点击卡片；工作区只保留一层边界。
- 禁止 Card 套 Card。内部结构使用分隔线、列表行和留白。

### Inputs / Fields

- 白色输入面、浅边框、20px 连续圆角；顶部搜索等宽控件按高度形成胶囊；焦点使用系统蓝色焦点环。
- 错误信息紧邻字段或操作区，说明问题和恢复动作。

### Navigation

- 桌面侧栏固定呈现课程建设和学习工具；激活项使用浅色背景，不使用粗黑边框。
- 移动端保留紧凑顶栏，侧栏内容进入抽屉。

### Data Strip

统计项共享一条上下分隔的数据带；数字、标签和图标形成单行节奏，不生成独立统计卡片。

## Do's and Don'ts

### Do:

- **Do** 先展示当前课程、当前任务和下一步动作。
- **Do** 使用真实 API 状态、空态、错误态和权限状态。
- **Do** 用列表、表格、画布和直接分组承载内容。
- **Do** 将复用尺寸放入 CSS 令牌或共享组件。

### Don't:

- **Don't** 使用重复标题、eyebrow、英雄数字模板或平均权重的 KPI 卡片墙。
- **Don't** 使用渐变、玻璃、装饰阴影、网格纹理或黑色强边框制造“高级感”。
- **Don't** 把 AI 候选表现为已进入正式知识图谱。
- **Don't** 为独立区块继续增加无意义外层容器。

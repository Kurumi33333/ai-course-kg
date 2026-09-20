---
target: current Dashboard page
total_score: 25
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 5
timestamp: 2026-08-11T04-40-09Z
slug: frontend-src-pages-dashboardpage-vue
closed: true
---
# Dashboard 设计审查

目标：`frontend/src/pages/DashboardPage.vue`。模式：Operate。

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|---|---:|---|
| 1 | Visibility of System Status | 3/4 | 有 loading、错误重试、任务状态和动态下一步，但运行态本轮未能 live 验证。 |
| 2 | Match System / Real World | 3/4 | 中文课程建设语义清楚，但“候选/抽取/Review”仍需要用户具备领域背景。 |
| 3 | User Control and Freedom | 3/4 | 有重试、Tab、详情和返回路径；Dashboard 缺少对主要建设流程的统一退出/回退感。 |
| 4 | Consistency and Standards | 2/4 | 页面使用共享组件，但存在两套 Dashboard CSS composition、按钮层级和视觉规则漂移。 |
| 5 | Error Prevention | 2/4 | 动态下一步有帮助，但多个入口并列，用户仍可能绕过课程建设顺序。 |
| 6 | Recognition Rather Than Recall | 3/4 | 导航、指标、状态和下一步均可见；重复标题增加识别噪音。 |
| 7 | Flexibility and Efficiency of Use | 2/4 | 有 Ctrl+K 和 Tab，缺少更直接的 Review/批量处理效率路径。 |
| 8 | Aesthetic and Minimalist Design | 2/4 | 卡片、边框、分隔线、Tab 背景和指标容器共同制造模板化噪音。 |
| 9 | Error Recovery | 3/4 | 页面错误有重试，空状态有下一步；深层任务失败恢复未在 Dashboard live 验证。 |
| 10 | Help and Documentation | 2/4 | 描述性文案存在，但没有解释知识图谱建设阶段和候选状态的上下文帮助。 |
| **Total** |  | **25/40** | **Acceptable：可用骨架，视觉层级和信息结构仍需明显收敛。** |

## Design Specificity Verdict

产品机制本身有特色：课程资料 → 抽取 → Review → 正式图谱。但 Dashboard 的呈现仍接近可替换的 AI/SaaS 管理后台：页面标题、彩色 eyebrow、小指标卡、圆角面板、活动表格和 Tab 都是通用组件语言，知识图谱、证据和人工审核门槛没有成为视觉主轴。

Detector 对目标 Vue 文件扫描结果为 0 findings；这只说明该 markup 目标没有命中 detector 规则，不能证明 CSS composition、层级或审美质量没有问题。目标源码存在两段 Dashboard composition 规则：一段是 12 列渐变 hero，另一段是后置的单列 focus/metric/activity 体系，视觉权威不唯一。

## Overall Impression

当前是“功能语义已经进入页面，但视觉还停留在 Dashboard 模板”的状态。最值得保留的是基于真实课程和任务状态计算的“下一步”；最大机会是让一个清晰的建设任务贯穿首屏，而不是让课程概览、四项指标和动态表格平分注意力。

## What's Working

1. `nextAction` 根据课程、任务和待审核候选动态决定下一步，产品逻辑比静态 KPI Dashboard 更真实。
2. Sidebar、PageHeader、状态、Tab、空状态和错误重试形成了可理解的操作骨架。
3. 当前课程范围明确，指标和活动数据有课程语义，不是虚构的全局 analytics。

## Priority Issues

### [P1] 首屏有三个标题层级，课程上下文被重复渲染

`AppLayout` 顶部显示“工作台”；`DashboardPage` 的 PageHeader 又显示当前课程名和描述；`DashboardCourseOverview` 再次显示课程名和描述。用户进入页面时无法快速判断当前主任务是看工作台、看课程，还是处理建设任务。

Fix：只保留一个页面标题 owner。建议顶部只保留 shell/context，PageHeader 使用“课程工作台”，focus 区只保留课程名、关键状态和一个主行动；删除重复描述。导出报告降为次级动作。

### [P1] 桌面端主次比例不稳定，当前源码把 focus 与指标强制堆成单列

`DashboardPage` 将 focus 和指标放在同一个 main grid 中；后置 CSS 把该 grid 设置为单列。与此同时，前一段 CSS 又定义了 12 列 hero + 4 项 insight 的另一种结构。1440px 桌面因此没有稳定的“主任务 8 / 支撑信息 4”关系，内容容易拉宽、留白变大、扫描路径变长。

Fix：确定唯一桌面 composition：左侧 7–8 列放建设主任务/下一步，右侧 4–5 列放待审核和任务状态；动态表格全宽但限制最大内容宽度。所有模块共享一条左/右边界线。

### [P1] 卡片、边框、分隔线和 Tab 背景叠加，视觉密度低但容器感过强

focus、metric strip、activity Card 都有边框/圆角/阴影；metric 内部还有分隔线，activity 内又嵌 Tab 和表头背景。每一层都在声明“这是一个模块”，导致没有真正的主面板。

Fix：保留一个主 focus surface；指标改成无卡片的平面统计带；activity 取消外层强边界或只保留表格分隔线；Tab 使用轻量文字/底线状态。用留白表达分组，不用连续浅边框表达层级。

### [P1] 字体层级过度依赖超大粗标题和 11px 元数据

页面标题最高约 36px，focus 标题最高约 44px，section 约 18px，而 eyebrow、状态标签和 metadata 多为 11px 并带 tracking。主标题之间权重接近，关键状态反而过小；中文不需要大面积 uppercase/tracking 作为层级手段。

Fix：只留一个 display title；课程名 30–36px，页面上下文 14–16px，section 18px，metadata 至少 12–13px。减少粗体和字距，使用位置、颜色和数值对比建立层级。

### [P1] 视觉语言仍是通用 AI Dashboard，没有把 Review gate 变成产品识别点

蓝/绿强调色、彩色指标、圆角卡片、柔和阴影、动态表格可以直接套到任意 AI SaaS。页面没有把“待审核候选不可直接进入正式图谱”转化成显著的视觉叙事，也没有区分老师建设和学生学习的首屏优先级。

Fix：围绕“资源 → 抽取 → Review → 正式图谱”建立单一进度/状态轴；把待审核数量、证据可追溯性和下一步 Review 作为核心内容。学生视角则优先学习路径/最近知识点；老师视角优先 Review/抽取，必要时按角色切换首屏任务。

## Cognitive Load

失败 5/8，属于高负荷：

- Single focus：页面同时要求用户看课程状态、四项指标、活动 Tab、导出和多级导航。
- Visual hierarchy：重复标题和同等强度的面板让主任务不突出。
- One thing at a time：状态、统计、动态和操作同时出现，没有清晰先后。
- Minimal choices：Sidebar 有 6 个主入口和最多 3 个次入口，Dashboard 内还有多个同类跳转。
- Progressive disclosure：指标、活动、任务和辅助入口全部首屏暴露。

通过分组解决了 Chunking、Grouping；课程上下文基本同屏，Working Memory 暂不判失败。

## Persona Red Flags

### Alex（Power User）

- 没有 Dashboard 级批量处理或一键进入待审核队列的高效路径。
- Ctrl+K 是全局搜索加速器，但不是课程建设流程的加速器。
- 同一个课程上下文在顶栏、PageHeader、focus 内重复出现，增加扫描成本。

### Sam（Keyboard/Screen Reader）

- 11px 低对比 metadata 和仅靠颜色/小圆点表达 tone 的状态需要额外确认。
- Card → Tabs → Table 的嵌套结构会增加线性阅读长度；当前 live focus 顺序未验证。
- 顶部图标按钮有 aria-label，这是正向点；但 Dashboard 的状态变化和动态下一步是否被及时宣布，本轮未能 live 验证。

## Minor Observations

- Sidebar 宽度本身合理，但 6 个主导航 + 3 个次导航与 focus 内的同类入口重复；可按“建设/学习”分组。
- `dashboard-reference-page` 没有明确最大内容宽度，超宽屏会让表格和统计带过度拉伸。
- `style.css` 中存在重复的 Dashboard reference composition 块，旧的 `.dashboard-course-hero` 与新的 `.dashboard-course-focus` 并存，容易让后续视觉修复继续叠加 override。
- Dashboard 使用多个原始 `Button`，而项目设计文档规定业务按钮统一走 `AppButton`；这会造成 motion、尺寸和层级漂移。

# 全站视觉统一：规格、归属与验收

更新：2026-10-10。页面结构和样式路径按当前代码核对；下方“检查记录”和“产品成熟度改进”保留 2026-10-07 当时的历史验收结果，不代表 10-10 之后改动的浏览器验收。

## 共同规格

视觉 Token 的唯一来源为 frontend/src/styles/tokens/。页面与共享组件直接消费这些规格。

| 项目 | 当前规格 | 所有者 |
| --- | --- | --- |
| 字体 | 页面大标题用 Noto Serif SC；正文、控件、表格与数字用 Noto Sans SC | tokens/primitives.css、shared/fonts.css |
| 字号 | 页面标题 30px / 移动 24px；区块标题 16–18px；正文 14–15px；辅助文字 13px | primitives.css、domains.css 中的 Token |
| 字重 | 400 / 500 / 600；Tailwind 字重映射到同一组 Token，禁用伪造字重 | foundation.css、primitives.css |
| 控件高度 | 默认 36px、紧凑 32px；移动端分别 40px、36px | domains.css 中的 Token、Button/Input/InputGroup/SelectTrigger/SearchField |
| 面板内边距 | 默认 14px、移动 12px；列表行使用共享间距 Token | domains.css 中的 Token |
| 常规圆角 | 条目 6px、控件 8px、面板 12px；圆形和胶囊保留形状语义 | tokens/semantic.css |
| 边框 | 浅色、深色均使用共享 1px 规格 | tokens/domains.css |
| 布局 | 导航、主工作区、按需上下文列；设置与单节点路径用有界单列，统计不单独占列 | WorkspaceColumns.vue、shell.css |
| 背景 | 保留点阵；文字密集的主区使用普通实色表面 | tokens/semantic.css、shared/app-canvas.css |
| 页面加载 | LoadingState / Spinner 在内容区水平与垂直居中，无可见外层卡片、文案或骨架 | LoadingState.vue、primitives.css |

字体随应用本地提供，保留 OFL 许可。两个界面字集共 556,936 字节，原常用字集为 4,826,180 字节；其余常用字按 512 字分片加载，扩展字集按需加载。此对比是字体文件大小，不代表任意课程的总下载量。通过 Chromium 实际渲染字体信息确认标题与区块标题使用本地 Noto 字体。

## 页面与样式归属

| 路由 | 当前结构 | 样式所有者 |
| --- | --- | --- |
| /login、/register | AuthShell、共享 Field/InputGroup/Button；独立未登录会话检查 | auth.css、Tokens |
| /dashboard | 真实下一步与待处理任务优先；课程摘要、学习路径和最近工作为右侧上下文 | domains/dashboard.css、dashboard-home-layout.css、dashboard-home-flow.css、dashboard-home-overview.css、dashboard-home-task-board.css、dashboard-home-activity.css、dashboard-home-graph-preview.css、dashboard-home-responsive.css；共享侧栏为 domains/dashboard-sidebar.css |
| /courses | CourseManagementLibrary 网格/紧凑列表 + CourseManagementFeatured；平板/手机端精选课程收为快捷操作并置于列表前 | domains/course-management-layout.css |
| /courses/:courseId、/resources、/extraction | 资源与抽取共用流程入口；真实资源/任务/审核/正式图谱状态与出处 | domains/course-detail-page.css |
| /courses/:courseId/review/:taskId? | 宽屏三栏；1024px 队列横向收紧、原文与详情并列；手机端横向候选队列、证据与审核操作 | domains/review.css、domains/review-workspace.css |
| /courses/:courseId/graph | GraphCommandBar + GraphCanvasWorkspace：工具栏、主画布、类型筛选；节点详情 Dialog | domains/graph.css、图谱 Token |
| /learning-path/:nodeId? | LearningPathOverview + LearningPathTimeline；单节点有界单列，多节点保留概览上下文 | domains/learning-path.css |
| /nodes/:nodeId | 说明与课程资源作为阅读主区，前置与后续关系作为紧凑上下文 | domains/node.css |
| /profile | 账号摘要 + 设置行；主题、访问范围、会话；桌面最大宽度 880px | domains/profile.css |
| /users | 标题区紧凑统计 + 完整宽度列表；桌面表格、移动分组；原角色/状态确认流程 | domains/users.css、UsersWorkspace/UsersSummaryStrip |

SearchField 当前被课程管理与用户管理使用；知识点全局搜索由 Header 弹窗统一承载。旧 ReviewAgentBubble、ReviewCandidateStack、ReviewCandidateList 及仅针对旧气泡的测试已删除；新审核桌保留人工确认和原业务规则。

## 级联边界

- 共享标题与说明由 shell.css 承载；首页消费同一标题和页面内边距 Token。
- 删除深色工作台边框加粗覆盖。Input、InputGroup、SelectTrigger、Button 同源消费控件高度。
- 课程管理与账号设置域样式已重写；删除视口锁高、嵌套滚动、旧设置侧栏布局及无效审核气泡样式。
- `styles/compat/` 已删除，不再参与级联；本轮没有批量迁移 Cascade Layers。删除 compat 目录不等于所有历史样式或未分层规则都已清理。
- 图谱类别色、置信度进度、G6 绘制与滚动测量保留必要运行时值；没有更换组件框架或引入另一套动画系统。

## 检查记录

- `pnpm lint`、`pnpm lint:styles`、`pnpm check:tokens`、`pnpm build` 均通过；定向 Vitest 11 个页面/交互测试文件共 48 项通过。构建仍报告现有 G6 大分块，本轮未调整打包策略。
- 使用真实本地 API 和管理员会话，对 13 个登录路由分别截图浅色/深色 × 1440×960、1024×900、390×844，共 78 个页面状态；登录、注册另覆盖浅色/深色桌面与移动端，共 8 张截图。
- 完成 18 项交互检查：课程紧凑/网格、筛选及空结果、搜索有结果/无结果、审核候选切换/详情/批量确认弹窗、图谱键盘选点/空筛选、用户筛选/确认弹窗、连续快速切页、加载、空课程、失败恢复及非管理员路由拦截。
- 用户列表 GET 延迟 1 秒时只显示独立 Spinner；在 1440×960、192px 侧栏下中心坐标为 (816, 480)，与主内容区中心一致。模拟一次 503 后只显示错误及重试入口，重试成功后恢复列表；未同时显示空态。非管理员访问 `/users` 被重定向到 `/dashboard`。
- 本轮生成 103 张截图；覆盖的页面没有横向溢出，浏览器未捕获异常为 0；快速切页后课程管理完整渲染。课程空列表和用户 503 使用浏览器路由模拟，其余页面使用本地 API。未提交审核、变更角色、停用账号、上传或抽取。
- 运行报告及截图位于 `output/quality-audit/2026-10-07/visual-refresh/`，结构化结果见 `report.json`。检查结果证明这些视口和交互状态正常，不替代用户对视觉方向的最终验收，也不代表所有竞态、业务失败态或 Safari/Firefox 已覆盖。

## 产品成熟度改进（2026-10-07）

- Dashboard 将真实下一步操作和待处理审核放在首屏主区，课程摘要、学习路径与最近工作作为次级上下文；沿用现有统计和课程数据。
- 课程管理在 1199px 以下把精选课程压缩为当前课程身份与两个快捷操作，并置于列表上方，消除手机端完整档案卡片与列表课程信息的重复。
- 审核中心在 1024px 使用横向候选队列、下方原文与详情双栏；手机端保留可横向浏览的短队列、证据、候选详情和固定审核操作。第一次截图发现三栏过窄后已返工。
- 资源页与抽取页共用流程入口；抽取概况显示资料、任务、待审核候选和正式图谱四步，数量来自课程/任务真实数据，加载中不显示假零值。正式图谱只展示人工审核后已有的正式节点，Review 闸门保持不变。
- 视觉复核中修正了手机端“正式知识点”标签的孤字换行，并给当前处理步骤增加明显焦点标记。
- 本轮四个页面定向测试 20 项通过；`pnpm lint`、`pnpm lint:styles`、`pnpm check:tokens`、`pnpm build` 和 `git diff --check` 通过。构建仍有现存知识图谱大分块警告。
- 最终本地浏览器审查生成 103 张截图：78 个登录路由状态覆盖浅色/深色 × 1440、1024、390；另有 18 项交互检查与 8 张未登录页面截图。浏览器错误 0、横向溢出 0；重点复核了 Dashboard、课程管理手机布局、课程四步流程以及 1024/390 审核工作区。截图与结构化结果见 `output/quality-audit/2026-10-07/visual-refresh/`。

保持中文 UI、课程隔离、既有 API/Pinia/路由权限及认证流程；AI 候选仍须人工 Review 才进入正式图谱。

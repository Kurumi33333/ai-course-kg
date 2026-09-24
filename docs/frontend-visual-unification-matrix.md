# 全站视觉统一：路由与样式归属矩阵

## 范围与入口

- 生产路由以 `frontend/src/router/index.ts` 为准；样式只由 `frontend/src/main.ts` 导入的 `frontend/src/styles/index.css` 进入应用。认证页通过 `App.vue` 的独立 `RouterView` 使用 `AuthShell.vue`；其他生产页由 `AppLayout.vue` 承载。
- `/component-states` 与 `/__reference/dashboard-01` 是开发/参考路由，不作为产品改造目标。`components/search/SearchField.vue` 在当前静态依赖图中不可达，搜索页实际使用 `SearchPage.vue` 的控件；本轮不为不可达文件建立第二份实现。
- 视觉原始 Token 放在 `styles/tokens/primitives.css`，语义映射放在 `semantic.css`，主题覆盖放在 `themes.css`，壳层/页面域 Token 分别归 `shell.css`、`domains.css`、`dashboard.css`。`tokens.css` 仅作为入口兼容层。
- 首页继续独占 `domains/dashboard-home-layout.css`、`domains/dashboard-home-theme.css` 与 `tokens/dashboard-theme.css` 中的纸感、玻璃、画布和 shader 参数；其他页面只复用普通工作台表面、文字、边框、主色和控件语义。

## 生产路由矩阵

| 路由/页面 | 页面入口与主要页面组件闭包 | 样式所有者 | 状态与覆盖记录 |
| --- | --- | --- | --- |
| `/login` | `pages/LoginPage.vue`、`layout/AuthShell.vue`、表单 Field/InputGroup、Button、ErrorState、AppTextLink | `styles/auth.css`、`styles/shell.css`、Tokens、共享原语 | 源码与控件依赖已审阅。当前管理员会话会按路由守卫重定向，不退出账号，因此没有登录页真实截图。 |
| `/register` | `pages/RegisterPage.vue`、`layout/AuthShell.vue`、表单 Field/InputGroup、Button、ErrorState、AppTextLink | 同登录页 | 与登录页共用认证壳层；当前会话重定向行为同上。 |
| `/dashboard` | `pages/DashboardPage.vue`；`components/dashboard/*.vue`、AppLayout、PageHeader、共享原语 | `domains/dashboard.css`、`dashboard-home-layout.css`、`dashboard-home-theme.css`、shell、Dashboard Token | 已检查管理员有数据态；浅色/深色桌面及 1024/390 宽度截图检查。首页原有 hover 清理保持。 |
| `/courses` | `pages/CourseManagementPage.vue`；CourseCreateSheet、CourseManagementFeatured、CourseManagementLibrary、CourseManagementLoadingState | `domains/courses.css`、`course-management-layout.css`、shell | 已检查课程列表/精选课程有数据态；浅色桌面与 390 宽度数据态截图。创建操作未触发。主操作颜色已改为复用 Button 的 primary 与 pill Token。 |
| `/courses/:courseId`、`/resources`、`/extraction` | `pages/CourseDetailPage.vue`；CourseCover、CourseDetailWorkflowBar、CourseResourceWorkspace、CourseExtractionWorkspace、CourseDetailSkeleton、AppFilePicker | `domains/courses.css`、`course-detail-reference.css`、`course-management-layout.css` | 资源与抽取标签均检查过有数据态；没有上传、抽取或修改业务数据。 |
| `/courses/:courseId/review/:taskId?` | `pages/ReviewPage.vue`；ReviewCommandBar、ReviewCandidateTable、ReviewProgressPanel、ReviewDetailDialog、ReviewBulkConfirmSheet、ReviewTableSkeleton | `domains/review.css`、shell、共享原语 | 已检查 3 条待审核候选的浅色桌面与 390 宽度状态；未批准/拒绝候选，保留人工 Review 门槛与键盘行为。 |
| `/courses/:courseId/graph` | `pages/GraphPage.vue`；GraphCanvasWorkspace、GraphCommandBar、GraphCanvasControls、图谱 renderer | `domains/graph.css`、shell、图谱 Token | 已检查 18 个节点/26 条关系和 390 宽度图谱外壳。画布、shader、节点渲染与动画参数未改。 |
| `/search` | `pages/SearchPage.vue`；KnowledgeGraph、EmptyState、ErrorState、LoadingState、StatusBadge、Tabs/Select/Button | `domains/search.css`、`domains/graph.css`（嵌入式画布尺寸）、shell | 已检查最近搜索与空搜索态，浅色桌面/移动及深色桌面状态；未提交搜索或改变历史记录。 |
| `/learning-path/:nodeId?` | `pages/LearningPathPage.vue`；LearningPathGuide、LearningPathOverview、LearningPathTimeline、LearningPathSkeleton、EmptyState/ErrorState | `domains/learning-path.css`、shell | 已检查单节点正式路径与无前置知识态，浅色桌面与 390 宽度。未标记学习进度或导出。 |
| `/nodes/:nodeId` | `pages/NodeDetailPage.vue`；NodeDetailSkeleton、AppCardLink、StatusBadge、EmptyState/ErrorState、Badge/Button | `domains/node.css`、shell | 已检查“人工智能”详情、4 项资源和无前置关系态，浅色桌面与 390 宽度。 |
| `/profile` | `pages/ProfilePage.vue`；PageHeader、AppActionLink、StatusBadge、Tabs、主题控件 | 新 `domains/profile.css`（断点规则）、shell、Tokens；基础视觉仍有 compat 规则 | 已检查管理员账号有数据态；浅/深色桌面和 390 宽度。临时切换主题后已恢复浅色，不退出账号。 |
| `/users` | `pages/UsersPage.vue`；UsersSummaryStrip、UsersWorkspace、UserTableSkeleton、UsersConfirmationSheet、StatusBadge/ErrorState | 新 `domains/users.css`（断点规则）、shell、Tokens；基础视觉仍有 compat 规则 | 已检查 9 个账号的浅色桌面/移动与深色移动状态；未变更用户、角色或启用状态。当前只覆盖管理员角色。 |

共享工作台闭包包括 `AppLayout.vue`、`PageContainer.vue`、`PageHeader.vue`、DashboardSidebar/SiteHeader/SearchControl，以及实际路由依赖到的 `AppButton`、`AppActionLink`、`AppTextLink`、`AppCardLink`、`AppFilePicker`、`AppFormField`、`AppIcon`、`AppIconButton`、`AppSelectControl`、`EmptyState`、`ErrorState`、`LoadingState`、`StatusBadge`、`TopEdgeBlur` 与 `components/ui/**` 控件。共享视觉由 Token 和现有控件承载；没有新增 Vue 组件、公共 props 或业务类型。

## 样式级联与动态值边界

- `styles/index.css` 继续按原次序导入现有 compat 模块。本轮未新增 compat 规则，也没有批量删掉兼容导入。
- 已将原先混在 `domains/graph.css` 的壳层、认证、Dashboard、课程、审核、搜索、学习路径、知识点、个人资料和用户管理断点规则迁至各自所有者；断点数值与原行为保持。Profile/Users 新文件当前承接断点规则，完整基础样式仍需后续按 compat 区块逐批迁移。
- 将跨页标题平衡规则归到 `shell.css`；Dashboard 保留首页专属标题、材质及交互规则。`compat/03-dashboard-parity.css` 中重复的通用工作台语义色板已由 Token 接管并删除，其他 parity 规则仍在。
- 资源/抽取/审核/学习/用户/节点常规表面改为消费工作台 surface Token。课程创建与精选课程主按钮复用共享 Button 的 primary 与 pill 变体，避免同一蓝色在页面模板重复定义。
- 保留必须运行时决定的值：审核置信度进度宽度、图谱节点/图例类别色、图谱尺寸与 shader 绘制值、滚动条测量值、Dashboard 纸张/玻璃绘制值。它们不是静态主题颜色或重复控件参数。
- `compat/important-registry.md` 按当前源码重新核对了文件计数；总数仍为 369。Graph 中跨域断点的 `!important` 随规则迁移回到对应域，没有把新的 `!important` 放进 compat。

## 验收记录与后续迁移边界

- 路由按浅色模式在 1440、1024、390 CSS 像素视口逐项导航并检查布局几何；1024/390 的首次加载帧可能仍在 App bootstrap 或接口骨架态，截图判断以页面加载完成后的状态为准。首页在 1440/1024/390、课程管理/审核/图谱/搜索/学习路径/知识点/个人资料/用户管理在 390 均检查了实际截图；其他有数据的路由在桌面检查过。
- 深色真实截图覆盖 Dashboard、Search、Profile 桌面态，以及 Users 移动数据态。暗色全路由、认证页、非管理员角色、各页错误态和所有复杂弹窗/表单态没有在本轮逐一截图。计划的每路由 8/10 视觉分数因此尚未作为完成指标宣告。
- `compat/task-surfaces.css` 与 `compat/01` 至 `compat/15` 仍为活动级联。首页之外的兼容规则按页面逐块迁移；只有完成对应主题/断点/状态截图和级联核对后，才删除旧选择器。特别保留 `graph.css` 中 G6 画布/全屏尺寸、`node.css` 与 `search.css` 中已登记的第三方布局覆盖。
- 开发路由、登录状态、用户数据、权限、API/Pinia、课程隔离、人工审核流程、依赖、shader 与动画系统均未改动。

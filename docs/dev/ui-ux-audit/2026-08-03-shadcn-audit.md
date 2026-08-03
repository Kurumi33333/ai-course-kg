# shadcn 语义与共享交互审查

日期：2026-08-03
范围：Vue 页面共享视觉、语义、可访问性和管理表单。项目没有 `components.json`，本次只沿用现有 Vue 组件和 CSS token，没有引入 React shadcn 代码或新依赖。

## 审查结论

现有页面视觉方向保持稳定。本阶段按 shadcn 的可迁移原则补齐共性层：语义 token、Button/Badge 状态、Field 的 label/control 关系、Tabs 的 `tablist`/`tab` 语义，以及可切换操作的 pressed 状态。没有调整业务信息架构、graph、route 或 API。

下表是基于当前源码和仓库已有页面结构的审查矩阵；本轮真实浏览器证据单列在文末，未把源码/build 结果冒充视觉验收。

| 路由 | 当前视觉/交互判断（源码审查） | 本轮改动映射 | 未真实验证项 |
| --- | --- | --- | --- |
| `/login` | 认证表单已使用共享 `AppField`；输入标签原先依赖嵌套 label，本轮补稳定 `id`/`for`。 | `AppField.vue`、`style.css` | 登录接口、键盘顺序、读屏朗读 |
| `/register` | 与登录共用字段和按钮；应保持同一 focus、disabled、loading 反馈。 | `AppField.vue`、`Button.vue`、`AppButton.vue` | 注册校验、错误态、移动端真实布局 |
| `/dashboard` | 页面依赖共享 Empty/Error/Button 等基础状态；不改变已有信息架构。 | `EmptyState.vue`、`ErrorState.vue`、`Button.vue`、`style.css` | 数据加载、空态/错误态截图、视觉回归 |
| `/courses` | 管理页保留课程统计和课程卡片；创建课程 Sheet 的字段统一为共享 Field。 | `CourseManagementPage.vue`、`AppFormField.vue`、`EmptyState.vue`、`ErrorState.vue` | 创建提交、服务端错误、Sheet 键盘/移动端验收 |
| `/courses/:courseId` | 课程详情沿用共享按钮、状态和错误反馈；本轮不改业务流程。 | `Button.vue`、`AppButton.vue`、`StatusBadge.vue`、`ErrorState.vue` | 资源数据、操作 loading、截图验收 |
| `/courses/:courseId/graph` | 图谱页不把普通流程导航改成 tab；只共享语义状态和按钮反馈。 | `Button.vue`、`AppButton.vue`、`ErrorState.vue` | 图谱真实渲染、缩放、移动端画布 |
| `/courses/:courseId/review/:taskId` | 候选类型和审核状态是互斥视图切换，适合 `tablist`/`tab`；编辑 Sheet 字段统一 label/id/control。 | `ReviewPage.vue`、`AppTab.vue`、`AppFormField.vue`、`StatusBadge.vue` | API 审核、保存/失败、读屏和分页 |
| `/search` | 结果类型是 tablist；关系图是可切换的按钮，状态通过 `aria-pressed` 表达。 | `SearchPage.vue`、`AppTab.vue`、`AppButton.vue`、`StatusBadge.vue` | 真实搜索、图谱切换、结果/空态截图 |
| `/learning-path/:nodeId?` | 保存路径是 toggle-like 操作，状态通过 `aria-pressed` 表达；路径内容和路由不变。 | `LearningPathPage.vue`、`AppButton.vue`、`StatusBadge.vue` | 真实路径数据、保存持久化、导出和移动端 |
| `/nodes/:nodeId` | 节点详情继续使用共享按钮、Badge、Empty/Error 组合。 | `Button.vue`、`AppButton.vue`、`StatusBadge.vue`、`EmptyState.vue`、`ErrorState.vue` | 节点数据、资源链接、截图验收 |
| `/profile` | 账户信息页继续复用共享状态与按钮，未改变业务表单。 | `Button.vue`、`AppButton.vue`、`ErrorState.vue` | 账户接口、禁用/保存 loading、视觉回归 |
| `/users` | 管理列表继续复用共享 Button/Badge/Error 语义；未改表格信息架构。 | `Button.vue`、`AppButton.vue`、`StatusBadge.vue`、`ErrorState.vue` | 权限操作、分页、移动端和读屏 |

## 共享壳层验收矩阵

状态定义：源码=静态代码审查；build=本轮 `pnpm build`；DOM=浏览器运行时 DOM；移动端=移动视口运行时；视觉=同视口截图/人工对照。

| 共享壳层 | 源码状态 | build 状态 | DOM 状态 | 移动端状态 | 视觉验收状态 |
| --- | --- | --- | --- | --- | --- |
| `AppLayout` | 已审查结构；本轮未改 | 已通过 | 桌面/移动 DOM 已验 | 移动视口已验 | Dashboard 移动导航截图已验 |
| 认证壳层（`AuthShell`） | 已审查共享布局；本轮仅通过 `AppField` 影响字段语义 | 已通过 | 登录/注册字段 DOM、label 语义已验 | 移动登录已验；注册窄屏未单独截图 | 注册页截图已留存；未做读屏验收 |
| `AppSheet` | 已审查 Sheet slot/close 接口；本轮未改壳层 | 已通过 | 创建课程/Review Sheet 打开、关闭、焦点回收已验 | 未单独验证窄屏 Sheet 滚动 | 创建课程 Sheet 截图已验 |
| 侧栏 / 顶栏 | 已审查桌面导航结构；本轮未改 | 已通过 | 当前项、导航链接、用户菜单已验 | 移动抽屉打开/关闭/跳转已验 | Review 与移动导航截图已验 |
| 移动导航 | 已审查现有移动导航代码；本轮未改 | 已通过 | 打开/关闭按钮和导航 DOM 已验 | 390×844 已验 | `dashboard-mobile-nav.png` 已验 |
| 焦点生命周期 | 已补 Button/AppTab/AppField 的语义 hook；Sheet 生命周期已运行时确认 | 已通过 | Tab 方向键/Home/End、Sheet 焦点回收已验 | 移动按钮焦点已验 | 未做读屏朗读顺序验收 |

## 改动映射

- `Button.vue`：所有 variants 改用 `--kg-*` 语义 token，增加 variant data 标记；统一 cursor、hover、focus-visible 基础行为。
- `AppButton.vue`：增加可选 `pressed`，透传 `aria-pressed`；loading 透传 `aria-busy`，spinner 使用 `aria-hidden`，loading 仍进入 disabled 状态。
- `StatusBadge.vue`：使用 `data-tone`，颜色由 semantic token CSS 决定，移除 raw red/green/blue/slate utility。
- `EmptyState.vue` / `ErrorState.vue`：Empty 使用可访问 status 区域并保留原 slot；Error 使用 `role="alert"` 和语义 token。
- `AppTab.vue`：保留 `active` API，补 `role="tab"`、`aria-selected`、非活动 `tabindex="-1"`；Review/Search 的两个导航改为 `role="tablist"`。
- `AppField.vue`：保留原 v-model 和 props，使用稳定生成的 input id，并绑定 label `for`。
- `AppFormField.vue`：新增共享 input/select/textarea Field，支持 v-model、type、placeholder、required、disabled、min/max/step、options、class；number input 转换为 number/null。
- `CourseManagementPage.vue` / `ReviewPage.vue`：只替换创建/编辑 Sheet 的 raw label 控件，保留原业务数据和提交函数。
- `SearchPage.vue` / `LearningPathPage.vue`：分别为关系图查看和保存路径绑定 pressed 状态。

## Semantic token 与魔法数字记录

本轮新增的状态色、focus ring 和交互过渡均集中在 `frontend/src/style.css` 的 `:root`，包括：

- primary border/soft surface/soft foreground；
- success、warning、danger、info 的 border/soft surface/soft foreground；
- error/empty surface；
- field focus ring 和 control transition。

后续可继续收敛的已有值：

- `.course-description-field` 的 `124px` 建议抽为 `--kg-course-description-min-height`；
- `.review-form` 的 `14px` 字段间距、label 的 `7px` gap 建议抽为 `--kg-review-form-gap`、`--kg-field-label-gap`；
- Badge 的水平/垂直 padding 和字号建议抽为 `--kg-badge-*`，以便密度变体统一；
- 现有页面中仍有局部颜色、间距和尺寸字面量，本阶段只记录，不扩大白名单清理范围。

## 分阶段验收

### A：共享 token / primitive

- `pnpm lint`、`pnpm build`、`git diff --check` 通过。
- raw red/green/blue/slate utility 在本次白名单共享组件和页面中为零。
- Button、Badge、Empty、Error、Tab 的 DOM 语义和主题 token 由源码检查确认。

### B：管理/审核表单与状态语义

- 创建课程和审核节点/关系 Sheet 的每个控件都有 label、稳定 id、对应 control。
- Review/Search 的 tablist 与 AppTab 语义完整；关系图、保存路径状态带 `aria-pressed`。
- 浏览器已确认键盘焦点、Tab 键盘导航和 Sheet 焦点回收；屏幕阅读器朗读顺序仍未验收。

### C：文档审查矩阵

- 本文覆盖全部规划路由、改动映射、未验证项和 token 建议。
- 不把源码检查、构建成功或仓库既有截图表述为本轮真实浏览器验收。

### D：lint/build + browser full-flow evidence

- 本轮已完成源码级 lint、生产 build、diff check，以及登录/注册、Dashboard、课程管理、课程详情、图谱、Review、搜索、学习路径、节点、个人中心、用户管理和移动导航的浏览器通路验收。
- 已保存同视口证据：`frontend/output/playwright/courses-sheet.png`、`review-desktop.png`、`dashboard-mobile-nav.png`、`register.png`。未执行会改变课程/审核数据的创建或确认提交；屏幕阅读器与真实提交后的服务端持久化仍需单独验收。

# 课程知识图谱系统：dashboard-01 重构功能清单

本清单用于视觉重构前后的功能回归，不改变 API contract、路由参数或现有业务状态。

| 路由 | 页面 | 数据入口 | 主要操作 | 必须保留的状态 |
| --- | --- | --- | --- | --- |
| `/login` | 登录 | `auth.store` / 登录 API | 登录、密码校验、失败重试 | loading、字段错误、接口错误 |
| `/register` | 注册 | `auth.store` / 注册 API | 注册、密码校验 | loading、字段错误、接口错误 |
| `/dashboard` | 概览 | `course.store`、`graphApi.graph`、`extractionApi.list` | 进入主课程、导入资源、打开知识点、打开任务 | loading、error、无课程、无知识点、无任务 |
| `/courses` | 课程管理 | `course.store` | 搜索、排序、分页、网格密度、创建课程、进入课程 | loading、error、空课程、创建校验 |
| `/courses/:courseId` | 课程详情 | `courseApi.detail`、`resourceApi.list`、`extractionApi.list` | 切换资源/抽取工作区、分页、打开资源、发起抽取 | loading、error、空资源、任务状态 |
| `/courses/:courseId/resources` | 资源与抽取 | 同课程详情 API | 上传、访问、预览、播放、删除/刷新资源 | 上传 loading、解析状态、错误、空资源 |
| `/courses/:courseId/extraction` | 抽取任务 | 同课程详情 API | 发起 AI 抽取、打开 Review、任务分页 | running/completed/failed/empty |
| `/courses/:courseId/review/:taskId?` | 审核中心 | `useReviewQueue`、课程/资源 API | 节点/关系切换、状态筛选、通过、拒绝、编辑、批量通过 | loading、error、empty、校验错误、提交状态 |
| `/courses/:courseId/graph` | 知识图谱 | `course.store`、`courseApi`、`graphApi` | 课程切换、搜索、筛选、布局、缩放、全屏、关系文字、节点详情 | loading、error、空图谱、节点选择同步 |
| `/learning-path/:nodeId?` | 学习路径 | `course.store`、图谱/路径 API | 查看推荐顺序、开始第一步、标记、查看节点、导出 | loading、error、empty、标记持久化 |
| `/search` | 智能搜索 | `useKnowledgeSearch` | 课程范围、关键词搜索、历史、结果类型、展开图谱 | loading、error、empty、无结果 |
| `/nodes/:nodeId` | 节点详情 | `graphApi.node`、资源 API | 查看关系、访问/预览/播放资源、进入图谱 | loading、error、empty、资源打开 |
| `/profile` | 账号设置 | `auth.store` | 查看资料、权限、状态、退出登录 | loading、error、账户状态 |
| `/users` | 用户管理 | `userApi`、`auth.store` | 搜索、筛选、改角色、停用/启用账号 | loading、error、empty、确认、最后管理员保护 |
| `/component-states` | 组件验收 | 本地状态 | 检查 Button、Tabs、Field、Sheet、Empty、Error | 默认、焦点、禁用、加载、错误、键盘操作 |

## 不得回归的跨页面行为

- `Ctrl/⌘ + K` 打开全局 Command，Escape 关闭；页面搜索仍独立存在。
- 课程上下文导航必须是真实路由，不使用课程页 hash 锚点。
- 图谱画布、无障碍节点列表、详情 Inspector 共用 `selectedNodeId`。
- 学习路径标记在刷新后仍然存在。
- 资源操作根据资源类型打开真实目标；上传提示与后端支持范围一致。
- 用户停用/启用需要确认，并保留最后管理员保护。
- 所有页面保留 loading、error、empty 和可用数据状态。

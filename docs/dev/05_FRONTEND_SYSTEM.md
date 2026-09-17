# 前端系统实现指南

## 目标
统一 Web 应用，不做独立复杂后台。普通用户看课程、图谱、搜索、详情、学习路径；admin 在同界面额外看到上传、抽取、Review、编辑、用户管理。

## 目录
```txt
src/
  api/{client.ts,auth.ts,users.ts,courses.ts,resources.ts,extraction.ts,review.ts,nodes.ts,relations.ts,graph.ts,search.ts}
  components/
    layout/{AppLayout.vue,TopNav.vue,PageHeader.vue,PageContainer.vue,ContentShell.vue,ActionBar.vue}
    motion/{MotionPage.vue,MotionCard.vue,MotionSheet.vue,MotionDialog.vue,MotionList.vue,MotionListItem.vue,Pressable.vue}
    primitives/{AppButton.vue,SmoothCard.vue,GlassPanel.vue,StatusBadge.vue,EmptyState.vue,LoadingState.vue,ErrorState.vue,ConfirmDialog.vue,DeleteConfirmDialog.vue}
    course/{CourseCard.vue,CourseGrid.vue,CourseFormDialog.vue,CourseStats.vue,ResourceList.vue,ResourceItem.vue,UploadResourceDialog.vue,ExtractionTaskList.vue,ExtractionTaskItem.vue}
    review/{ReviewHeader.vue,ReviewTabs.vue,CandidateNodeCard.vue,CandidateRelationCard.vue,CandidateStatusBadge.vue,ConfidenceIndicator.vue,EvidenceBlock.vue,CandidateEditDialog.vue,BulkAcceptDialog.vue}
    graph/{KnowledgeGraph.vue,GraphToolbar.vue,GraphSearchBox.vue,GraphSearchResults.vue,RelationLegend.vue,NodeDetailPanel.vue,LearningPathView.vue,NodeFormDialog.vue,RelationFormDialog.vue,GraphEmptyState.vue}
    user/{UserRoleTable.vue}
    ui/
  design/{tokens.ts,motion.ts,theme.ts}
  pages/{LoginPage.vue,RegisterPage.vue,DashboardPage.vue,CourseManagementPage.vue,CourseDetailPage.vue,GraphPage.vue,ReviewPage.vue,LearningPathPage.vue,SearchPage.vue,NodeDetailPage.vue,ProfilePage.vue,UsersPage.vue}
  router/index.ts
  stores/{auth.store.ts,course.store.ts}
  types/{auth.ts,user.ts,course.ts,resource.ts,extraction.ts,knowledge.ts,graph.ts,search.ts}
```

## API Client
所有请求必须走 `src/api/client.ts`。页面和 store 可以调用 API；业务组件默认不直接调用 API。

## 路由
```txt
/login
/register
/courses
/courses/:courseId
/courses/:courseId/graph
/courses/:courseId/review/:taskId
/users
```
未登录只能访问 login/register。Review 和 users 只允许 admin。

## Store
`auth.store.ts` 管理 token、user、登录、注册、me、logout、isAdmin。
`course.store.ts` 管理课程列表和当前课程。不要把图谱全塞进 course store。

## 页面职责
页面负责 route、API、页面级 loading/error、权限显示、组合组件。页面不负责复杂 UI 细节、图谱底层渲染、重复表单逻辑、复杂 motion 参数。

## 组件职责
业务组件负责展示数据和 emit 事件。默认不读 route、不跳转、不调 API、不改 localStorage、不写 spring 参数。

## 通用组件
- `EmptyState`：课程空、资源空、候选空、图谱空、搜索空。
- `LoadingState`：页面、列表、图谱、Review、抽取 running。
- `ErrorState`：接口失败、任务失败、解析失败、LLM 失败。
- `ConfirmDialog` / `DeleteConfirmDialog`：删除和危险操作。
- `StatusBadge`：任务状态、候选状态、角色、置信度、文件类型、节点类型、关系类型。

## Motion 体系
强制使用 motion-v。

组件：
- `MotionPage`：页面进入，opacity 0->1，y 12->0，spring smooth。
- `MotionCard`：课程卡、资源卡、Review 卡。hover 轻微上浮，tap 轻微缩放。
- `MotionSheet`：右侧节点详情、编辑面板。
- `MotionDialog`：表单弹窗、批量确认。
- `MotionList` / `MotionListItem`：列表增删、Review 候选移除、搜索结果。
- `Pressable`：按钮、可点击卡片、工具栏按钮、搜索结果项。

禁止使用 @formkit/auto-animate、@vueuse/motion、GSAP、anime.js。禁止 CSS keyframes 做业务动画。

## AppButton
所有业务按钮必须使用 `AppButton`。结构：`AppButton -> Pressable -> shadcn-vue Button`。

按钮 press 必须用 motion-v spring：scale 0.965, y 1。禁用状态不动画。禁止 `active:scale-*`。

variants：`primary`、`secondary`、`ghost`、`danger`。sizes：`sm`、`md`、`lg`、`icon`。

## Course 组件
CourseDetailPage 流程：上传资源 -> 刷新列表 -> 发起抽取 -> 返回 running task -> 轮询 task -> completed 后进入 Review。

## Review 组件
`CandidateNodeCard` 和 `CandidateRelationCard` 不直接调用 API，只 emit `accept/reject/edit`。ReviewPage 负责调用 API。

卡片必须显示：名称/关系、类型、置信度、evidence_text、状态、操作按钮。

候选关系确认前如 source/target 缺失，前端必须提示“将自动创建最小节点”。

## Graph 组件
`KnowledgeGraph` 只负责 G6 渲染和事件，不请求 API。GraphPage 管理数据加载、搜索、节点详情、编辑。

`KnowledgeGraph` emits：`nodeClick(nodeId)`、`edgeClick(relationId)`。

## 错误和 Loading
登录、注册、上传、抽取、轮询、Review、确认、拒绝、批量确认、图谱加载、搜索、保存节点/关系、改角色都必须有 loading，避免重复点击。

## 实现顺序
先 API client、auth、layout、motion/AppButton，再课程、资源、图谱、Review、搜索、用户管理，最后统一 iOS-like 视觉和 motion。

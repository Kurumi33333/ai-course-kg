# 前端系统实现指南

本文记录当前前端的模块边界和唯一事实来源。跨文件的强制规则以仓库根目录 `AGENTS.md` 为准；页面视觉和动效场景以 `src/design/` 与 `src/styles/tokens/` 为准。

## 产品不变量

- 界面保持中文；课程资源、任务、候选和正式图谱数据始终按 `course_id` 隔离。
- AI 只生成待审核候选。只有人工 Review 通过后，候选才能进入正式知识图谱。
- 保持现有 API、Pinia 业务状态、认证和路由权限语义；视觉整理不得改变这些行为。

## 当前目录职责

```text
src/
  api/          请求客户端、类型化请求、接口适配和按领域划分的 API
  components/   页面组合、领域组件、共享原语、shadcn-vue UI 和图标适配器
  composables/  页面/领域工作流的请求、交互和异步状态协调
  design/       Motion 场景规范和共享交互逻辑
  domain/       前端领域规则、状态映射和纯数据计算
  lib/          路由、异步控制、格式化和通用工具
  pages/        路由页面；组合功能模块并连接页面级状态
  router/       路由、懒加载、认证和权限守卫
  stores/       跨页面共享的认证与课程状态
  styles/
    tokens/     颜色、字体、尺寸、间距、动效和断点的唯一视觉来源
    shared/     全局工作台、排版、材质、无障碍和交互样式
    domains/    按页面/领域组织的样式
  types/        API 生成类型与前端领域类型
  vendor/       第三方运行时适配
```

页面级样式通过页面组件的 `<style src>` 延迟加载。开发专用的 `reference/` 页面和 `ComponentStatesPage.vue` 不属于生产路由。

## 依赖与单一真相源

- 页面负责组合与路由上下文；请求竞态、轮询和复杂业务状态放在对应 composable/store 中。
- 领域规则和纯数据转换放在 `domain/`。共享 UI 原语不直接依赖 API、业务 store 或页面。
- API 请求统一经过 `src/api/request.ts`；`client.ts` 是请求基础设施，不由页面或组件直接调用。API 响应适配集中在 `api/adapters.ts`。
- `src/types/api.generated.ts` 由后端 OpenAPI 生成；`src/types/backendVocabulary.generated.ts` 由后端领域枚举生成节点、关系、抽取模式、用户角色和业务状态。两者禁止手工编辑，使用 `pnpm api:types` 更新、`pnpm check:api-types` 验证。共享领域类型由 `src/types/` 定义并通过类型 barrel 导出，不在页面重复声明。
- 应用路由由 `src/lib/routes.ts` 集中管理；状态枚举和状态映射由 `src/domain/` 集中管理。
- 图标包只通过 `components/icons/lucide-motion-adapter.ts` 接入；产品图标语义由 `AppIcon` 和图标映射维护。
- 依赖方向由 `pnpm check:architecture` 检查：循环引用、不可达生产模块、越层引用、直接 API 客户端引用、绕过图标适配器、硬编码应用路由和散落断点都会失败。

## 页面状态与共享组件

- 页面加载使用 `LoadingState` 的单独 Spinner；页面态居中，不显示骨架或额外卡片。操作级等待只在对应按钮/行内反馈，不替代页面加载态。
- `EmptyState` 表示真实空数据；加载未完成时不得短暂显示空态。`ErrorState` 提供错误说明和适用的重试操作。
- 共享按钮、输入、选择器、搜索字段、状态徽标和卡片优先使用 `components/primitives/` 与 `components/ui/`，不在业务页面复制基础控件。
- 业务组件可以通过共享路由 helper 导航，但不得绕过 API 层直接发请求。复杂请求和跨页状态归 composable/store 所有。

## 样式与动效

- 视觉数值只在 `styles/tokens/` 定义；共享外壳、页面域和组件样式分别归 `shared/`、`domains/` 和组件自身所有。已删除的 `styles/compat/` 不得重建为覆盖层。
- 断点只在 `tokens/breakpoints.css` 定义，并通过 `@custom-media` 使用；圆角、颜色、控件高度和阴影不得在页面散落硬编码。
- 页面布局和阴影遵守 `src/design/shadow-clipping-guidelines.md`；处理阴影必须检查完整祖先链的裁切边界。
- `motion-v` 是 DOM 动效主库。只在明确表达交互、状态或布局变化时添加动效；默认不用 spring、bounce、stagger 或无语义缩放。具体场景与节奏以 `src/design/motion-guidelines.md` 和 `styles/tokens/motion.css` 为准。
- 保留 Reka UI 的语义、焦点、键盘和 Portal 行为；遵守 `prefers-reduced-motion`。仅在 pin/scrub 或复杂多段时间轴确有需求时才引入 GSAP。

## 路由和权限

当前生产页面包括登录/注册、工作台首页、课程列表与详情、资源/抽取、审核中心、知识图谱、学习路径、节点详情、账号设置和用户管理。全局搜索由 Header 弹窗承载，没有独立的智能搜索路由。审核中心与用户管理的管理员权限由路由守卫和后端权限共同保障。

## 常用检查

在前端目录运行：

```text
pnpm lint
pnpm lint:styles
pnpm check:tokens
pnpm check:architecture
pnpm check:api-types
pnpm test:run
pnpm build
```

`scripts/verify.ps1` 汇总前后端 lint、类型、测试、架构、Token、API 类型同步和生产构建检查。

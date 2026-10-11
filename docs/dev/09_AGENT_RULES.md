# Agent 开发规则

本文件是开发文档入口；冲突时以仓库根目录 `AGENTS.md` 为准。实现前先检查当前工作树、现有组件和模块边界，遵循“复用、扩展、抽象、新建”的顺序。

## 必须保持的业务不变量

- AI 抽取结果只能进入候选表；只有人工 Review 通过后才能写入正式图谱。
- 课程资源、任务、候选、节点和关系必须按 `course_id` 隔离。
- 保持中文 UI、现有认证和权限语义。不得通过前端隐藏入口替代后端鉴权。
- 不改变 API、Pinia 业务状态或确认流程，除非当前任务明确要求。

## 模块边界与唯一真相源

- 页面负责路由上下文和功能组合；复杂请求、轮询、竞态保护和复用业务状态放在 composable/store。
- `domain/` 保存纯领域规则和状态映射；`contracts/` 保存后端请求、响应 DTO；`api/` 负责请求及响应适配。
- 前端请求经过 `frontend/src/api/request.ts`；禁止页面、业务组件和共享 UI 直接调用底层 API client。
- API 类型由 OpenAPI 生成，设计数值由 `frontend/src/styles/tokens/` 管理，路由路径由 `frontend/src/lib/routes.ts` 管理。禁止另建平行类型、常量或业务逻辑。
- 共享 UI 优先复用 `components/primitives/` 和 `components/ui/`。替代旧实现后删除旧代码，不保留兼容副本。
- 新 CSS 按 Token、shared、domain 或组件自身归属；禁止向 `styles/compat/` 增加覆盖，避免无理由使用 `!important`。

## Motion 与交互

- `motion-v` 是 DOM 动效主库。先读 `frontend/src/design/motion-guidelines.md`，按场景选择是否动效及节奏。
- 普通按钮按压、导航和弹层不默认使用 spring、bounce、stagger、缩放入场或级联动画。仅当交互直接操控且释放速度需要延续时使用 spring。
- 同一属性只能由 CSS 或 Motion 其中一方控制；保留 Reka UI 的键盘、焦点、语义和 Portal 行为，并支持 reduced motion。
- 只有确有 pin/scrub 或复杂多段时间轴需求时才考虑 GSAP。

## 样式与页面状态

- 断点统一定义在 `frontend/src/styles/tokens/breakpoints.css`；CSS 自定义属性与 `@custom-media` 分别管理，不混为一类 Token。
- 页面加载使用共享 `LoadingState` Spinner，不使用骨架屏或外层装饰容器。空态、错误态和加载态不能重叠；错误态应提供适用的重试入口。
- 阴影裁切遵循 `frontend/src/design/shadow-clipping-guidelines.md`，核对目标元素完整祖先链和实际绘制边界。
- 页面样式优先复用 Token 和已有域样式；不为视觉对齐而重建第二套标题、控件、卡片或布局原语。

## 验证与交付

- 运行与本次改动相关的现有检查；前端入口见 `frontend/package.json`，完整验证使用 `scripts/verify.ps1`。
- 检查重复实现、无效旧代码、未引用模块、类型来源和 API 边界；构建成功不能代替浏览器视觉/交互验收。
- 未经明确要求不修改 CI 工作流，不提交或推送代码。

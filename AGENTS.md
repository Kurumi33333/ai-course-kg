# ai-course-kg 项目规则

## 范围与不变量

- 默认只改前端视觉；不改后端、API、Pinia、路由权限、认证流程或 `course_id` 隔离。
- AI 抽取候选必须经过人工 Review，不能绕过审核进入正式图谱。
- 保持中文 UI、现有业务状态、空态、错误态、加载态和交互行为。

## 玻璃效果引导

- 依赖来源是 [WXperia/liquid-glass-vue](https://github.com/WXperia/liquid-glass-vue) 与 npm 包 `@wxperia/liquid-glass-vue`；统一使用其公开入口 `LiquidGlass`。`LiquidButton.vue` 只负责按钮语义、尺寸和事件适配，不重复实现材质层。
- 优先转发官方参数；页面有明确目标时再按官方文档调节 `displacementScale`、`blurAmount`、`saturation`、`aberrationIntensity`、`elasticity`、`mode`、`effect` 和 `overLight`，不要把单页数值固化成全局规范。
- 保留依赖自带的模糊、折射、边缘高光和交互；不要叠加第二套背景、边缘发光或聚焦光圈。`shader` 依赖浏览器 `Worker`，SSR/jsdom 等无 `Worker` 环境回退 `standard`。
- 改动后用真实浏览器截图检查静止/激活状态的模糊、高光和位置一致性；Safari/Firefox 的位移效果按依赖支持情况验收。
- 顶部或边缘模糊优先复用 `frontend/src/components/primitives/TopEdgeBlur.vue`，采用纯 CSS 分层 `backdrop-filter` 与 `mask-image`；模糊层不承载交互，保留 WebKit 和 reduced-transparency 降级。

## Motion 动效

- 修改动画前阅读 `.agents/skills/motion/SKILL.md` 与 `frontend/src/design/motion-guidelines.md`。官方 skill 用于 Motion/Vue API 和文档检索；项目场景规范决定哪些地方动、幅度和节奏，并覆盖与项目风格冲突的通用建议。
- 只在动效能说明交互、状态或布局变化时添加；普通 DOM 动效禁止默认 spring、bounce、stagger、页面入场和无语义缩放。数值复用 `frontend/src/styles/tokens/motion.css`。
- 保持 `motion-v` 为 UI 动效主库；保留 Reka UI 的语义、焦点、键盘和 Portal 行为，以及 reduced-motion 支持。只有实际需要 pin/scrub 或复杂多段时间轴时才考虑 GSAP。

## 实施与验证

- 辅助面板的外层负责位置、纸张材质和阴影，预留胶带与阴影空间；滚动放在内层内容区，仅内容超高时启用。禁止越界回弹（`overscroll-behavior: none`）；必要时将底部操作固定在面板内，只滚动中间内容，避免装饰被滚动视口裁切。
- 阴影与容器裁切按 [阴影裁切规范](frontend/src/design/shadow-clipping-guidelines.md) 执行。涉及 `box-shadow`、`drop-shadow`、`overflow`、`clip-path`、mask 或 `contain: paint` 时，必须检查投影元素的完整祖先链和真实绘制边界；开发环境可用 `window.auditShadowClipping()` 辅助定位，不能只检查自身样式或依赖 lint/build。

- 优先复用现有共享组件和样式；只有确有需要时再补充可复用参数或 Token。
- 样式异常按“目标元素 → 计算样式/盒尺寸 → 命中规则 → 组件、主题/响应式、`!important` → 运行时指令写入的 inline 样式/属性”追根；值与观感不符时核对浏览器几何归一化和当前加载的 CSS，修真正生效的源头，不叠加覆盖。
- 视觉 Token 的唯一真源是 `frontend/src/styles/tokens/`；Vue/TypeScript 只消费 CSS Token，除非运行时绘制必须使用数值。`--kg-radius-signature` 定义在 `tokens/semantic.css`，禁止通过 AppLayout inline style 再注入同名静态值。改动需检查目标完整级联（基础类、主题/响应式规则、`!important` 与运行时 inline）；必须核对浏览器计算值，不能只确认 Token。
- 修改后做必要的静态检查；浏览器截图和交互由用户验收，除非明确要求，不主动启动浏览器或运行大套测试。
- 样式治理：禁止向 frontend/src/styles/compat/ 新增覆盖；样式与视觉值进入 Token、共享原语或对应 domain。CSS 变量引用必须有定义、运行时写入或显式 fallback；断点 Token 保持单一来源。新增样式通过 pnpm lint:styles 与 pnpm check:tokens。
- Cascade Layers：先审计未分层规则与 scoped 样式，再做单域试点；未分层普通声明优先于分层普通声明，禁止把旧 CSS 批量包进 layer。

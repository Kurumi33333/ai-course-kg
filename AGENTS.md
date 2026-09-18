# ai-course-kg 项目规则

## 范围与不变量

- 默认只改前端视觉；不改后端、API、Pinia、路由权限、认证流程或 `course_id` 隔离。
- AI 抽取候选必须经过人工 Review，不能绕过审核进入正式图谱。
- 保持中文 UI、现有业务状态、空态、错误态、加载态和交互行为。

## 视觉基线

- 方向：Linear 信息密度 + iOS26-like squircle；Neutral/Zinc 黑白灰，支持 Light/Dark。
- 全局字体、字号、间距和圆角走 Token，禁止页面漂移和新增散落魔法数字。
- 圆角：compact 6px、control 8px、panel 12px、overlay 16px、workspace 20px、pill 9999px。
- 形状分工：卡片/面板走 `corner-shape: squircle`（保留 `vSmoothCorner` 降级）；胶囊（Pill）与正圆严禁 squircle（防端点压扁失真），必须强制 `corner-shape: round`；禁止在 Button 等 size 变体中硬编码覆盖圆角。
- 边界系统：业务卡片、Hero 分区和独立操作胶囊统一使用 2px 的低对比 Token 边界；禁止新增高亮纯色 1px 硬边框。主视觉与信息区接壤时优先使用左到右的 alpha `mask-image` 渐变消除硬切。
- 禁止硬矩形交互控件、黑色强边框、容器套娃和新增 `!important`。
- 页面背景连续透明；卡片保留自身 surface；滚动条只显示 thumb，不显示轨道。
- 应用壳层全局统一：Header 48px、Sidebar 176px、导航项 32px；顶部操作滚动时固定悬浮。

## Progressive Edge Blur

- 只用纯 CSS：一个明确尺寸的 overlay，多个绝对定位层叠加递增 `backdrop-filter`。
- 每层使用 `mask-image` 与 `-webkit-mask-image` 渐变；必须提供 `-webkit-backdrop-filter` fallback。
- overlay 必须 `pointer-events: none`；交互控件独立置于更高层，不能放进 blur 层。
- 不引入 React/Motion `ProgressiveBlur` 或新的 blur 依赖；参数统一放 `frontend/src/design/tokens.ts`。
- 默认不加 tint；仅在确有滚动伪影时使用透明到 surface 的渐变，不能形成 Header/面板。
- 尊重 reduced-transparency，并提供不阻塞交互的非 blur fallback。
- 固定/吸顶 blur 下方必须保留安全顶部间距，标题不能被遮挡。

## 实施与验证

- 优先复用 shadcn-vue 和项目共享组件；缺能力先补共享组件，不手搓页面控件。
- 视觉改动直接在 `main` 快速落地；用户负责浏览器视觉验收，除非明确要求不启动浏览器或跑大套测试。
- 代码完成后只做必要静态检查（如 `git diff --check`）；不做过度 review。

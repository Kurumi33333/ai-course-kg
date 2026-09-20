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

## 实施与验证

- 优先复用现有共享组件和样式；只有确有需要时再补充可复用参数或 Token。
- 修改后做必要的静态检查；浏览器截图和交互由用户验收，除非明确要求，不主动启动浏览器或运行大套测试。

# 公开前端演示

Cloudflare Pages 项目：`ai-course-kg-demo`。

生产构建启用 `VITE_PUBLIC_DEMO=true`，入口 `/demo`，使用前端内置的计算机网络示例数据。此页面不请求后端、不支持真实上传或在线 LLM 抽取。原有 FastAPI 业务路径及其实现不受影响。

安装与构建：`pnpm install --frozen-lockfile && pnpm run build`。演示模式仅改变根路由的默认重定向，保留独立的 `/demo` 入口。

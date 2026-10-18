# 公开前端演示

Cloudflare Pages 项目：`ai-course-kg-demo`（kg.theoryu.me）。

演示站运行的是**项目本身的前端**：落地页、工作台、课程管理、资源与抽取、审核中心、G6 知识图谱、知识点详情、学习路径和用户管理都是正式页面。构建时启用 `VITE_PUBLIC_DEMO=true` 后：

- `src/api/client.ts` 把 axios 的 adapter 换成 `src/demo/mockAdapter.ts`，所有接口在浏览器内存里应答，不请求后端；
- `src/demo/mockDatabase.ts` 按后端规则模拟图谱、详情分组、学习路径、关键词搜索、审核决策与批量通过；
- `src/demo/seed.ts` 是示例课程：计算机网络（含已审核图谱、待审核候选和一份尚未抽取的第 6 章讲义）、数据结构，以及一门空课程；每个知识点的证据句都出自对应资料分段；
- 访客自动以演示账号（管理员）登录，根路径进入落地页，旧的 `/demo` 链接重定向到落地页。

演示环境的限制：抽取是按预置结果模拟的（约 5 秒完成），没有调用大模型；上传只在浏览器里解析 `.txt`，并用课程词表做规则匹配；所有改动保存在内存中，刷新页面即恢复初始数据。

正式构建（不设置 `VITE_PUBLIC_DEMO`）不会包含 `src/demo/` 的任何代码，FastAPI 业务路径不受影响。

本地预览：`pnpm exec vite --mode demo`。部署：`pnpm deploy:demo`。

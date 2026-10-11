# 知序前端

基于 Vue 3、TypeScript、Vite、Pinia 与 Reka UI 的课程知识图谱工作台。

## 本地开发

```powershell
pnpm install --frozen-lockfile
copy .env.example .env
pnpm dev
```

默认开发地址为 `http://127.0.0.1:5175`。如果端口被占用，Vite 会自动尝试下一个可用端口，实际地址以启动输出为准。前端通过 `.env` 中的 `VITE_API_BASE_URL` 连接后端。

## API 类型

API 请求的路径、方法、参数、请求体和成功响应由 FastAPI OpenAPI 类型约束，所有 API 调用统一经过 `src/api/request.ts`。API 侧类型直接复用生成的 OpenAPI 契约，避免维护第二套重复 DTO；`src/api/adapters.ts` 只处理需要校验或转换的值，例如状态枚举和分页项映射。运行 `pnpm api:types` 从当前检出的后端源码更新 `src/types/api.generated.ts`；运行 `pnpm check:api-types` 可检查生成文件是否与源码契约一致，不需要启动后端服务。脚本优先使用仓库根目录 `.venv`；其他环境可通过 `BACKEND_PYTHON` 指定已安装后端依赖的 Python 解释器。不要手改生成文件。

## 质量检查

```powershell
pnpm test:run
pnpm lint
pnpm lint:styles
pnpm check:tokens
pnpm check:architecture
pnpm build
```

`build` 会先执行 Vue/TypeScript 类型检查，再生成生产构建。样式视觉值统一从 `src/styles/tokens/` 消费；改动后同时运行 Stylelint 与 CSS Token 检查。架构检查会阻止循环依赖、悬空本地导入、不可达的生产模块，以及领域层、API 层和基础 UI 跨越职责边界依赖高层模块。

完整前后端本地门禁见仓库根目录的 `scripts/verify.ps1`。

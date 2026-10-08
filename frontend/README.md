# 知序前端

基于 Vue 3、TypeScript、Vite、Pinia 与 Reka UI 的课程知识图谱工作台。

## 本地开发

```powershell
pnpm install --frozen-lockfile
copy .env.example .env
pnpm dev
```

默认开发地址为 `http://localhost:5173`。前端通过 `.env` 中的 `VITE_API_BASE_URL` 连接后端。

## 质量检查

```powershell
pnpm test:run
pnpm lint
pnpm lint:styles
pnpm check:tokens
pnpm build
```

`build` 会先执行 Vue/TypeScript 类型检查，再生成生产构建。样式视觉值统一从 `src/styles/tokens/` 消费；改动后同时运行 Stylelint 与 CSS Token 检查。

完整前后端本地门禁见仓库根目录的 `scripts/verify.ps1`。

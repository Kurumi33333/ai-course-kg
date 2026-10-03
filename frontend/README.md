# 课程知识图谱前端

在 `frontend` 目录运行：

```sh
pnpm install --frozen-lockfile
pnpm dev
```

## 本地验证

| 命令 | 用途 |
| --- | --- |
| `pnpm test` | 开发时监听文件变化并运行 Vitest |
| `pnpm test:run` | 单次运行组件、composable 和 store 测试 |
| `pnpm typecheck` | 使用 vue-tsc 检查 Vue 模板和 TypeScript 类型 |
| `pnpm test:check` | 类型检查通过后再运行全部前端测试 |
| `pnpm lint` | ESLint 检查 |
| `pnpm build` | 类型检查及生产构建 |

这些命令在本机执行，不使用 GitHub Actions 额度。项目根目录的
`scripts/verify.ps1` 已包含前端测试、lint 和构建，以及后端检查。

Vitest 会转换 TypeScript，但不会替代类型检查。`test:run` 全绿不代表
`test:check` 或 `build` 一定能通过；提交前使用 `test:check`，发布前仍需执行构建。

## 测试约定

- `src/test/setup.ts` 在每个用例结束时卸载已挂载组件、清理浏览器存储和 DOM、恢复真实计时器。
- 全局清理 mock 调用记录并恢复 spy；依赖不同返回值的测试在 `beforeEach` 中显式重设 mock，避免继承前一个用例的实现。
- 通过 `src/test/deferred.ts` 控制请求完成顺序，验证取消、迟到响应、分页失败和重试，不依赖真实网络或固定等待时间。
- 课程 store 测试覆盖课程切换、缓存重验证、分页原子更新；审核编辑器测试覆盖字段校验、请求载荷、保存失败保留草稿及重试。
- 组件/API mock 测试只能验证前端行为。正式入库、课程隔离和抽取质量仍需后端及端到端验证；jsdom 不用于判断图谱实际布局或视觉效果。

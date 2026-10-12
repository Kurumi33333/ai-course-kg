# 知序 · 课程知识图谱工作台

知序的核心链路：

注册登录 -> 创建课程 -> 上传资源 -> 解析分段 -> AI/规则抽取候选 -> Review -> 正式图谱 -> 搜索与学习路径。

## Backend

```powershell
cd backend
python -m venv ..\.venv
..\.venv\Scripts\python -m pip install -r requirements.txt
copy .env.example .env
..\.venv\Scripts\python -m alembic upgrade head
..\.venv\Scripts\python scripts_create_admin.py --username admin --email admin@example.com --password admin123456
..\.venv\Scripts\python scripts_create_test_user.py --username tester --email tester@example.com --password tester123456
..\.venv\Scripts\python -m uvicorn app.main:app --reload --no-server-header
```

本地浏览器验收可直接运行 `..\scripts\setup-local-accounts.ps1` 初始化这两个账号。登录成功后，前端会把 JWT 保存在当前浏览器的 `localStorage` 中，刷新或重启开发服务不会丢失登录态；只有清理站点数据或令牌过期后才需要重新登录。

一键启动前后端：

```powershell
.\scripts\dev.ps1
```

API health check: `GET http://localhost:8000/api/health`

### Optional Redis graph cache

The course graph endpoint can cache responses in Redis for 30 seconds. Successful graph writes advance a per-course cache generation; if Redis is unavailable, the API reads directly from SQLite. Start a local Redis instance with:

```powershell
docker run --rm --publish 127.0.0.1:6379:6379 redis:7.4-alpine
```

Then set `REDIS_URL=redis://127.0.0.1:6379/0` in `backend/.env`. Adjust `GRAPH_CACHE_TTL_SECONDS` if needed. The Redis integration and concurrent write tests run when `REDIS_TEST_URL` is set; CI starts Redis automatically.

## Frontend

```powershell
cd frontend
pnpm install --frozen-lockfile
copy .env.example .env
pnpm dev
```

Frontend defaults to `http://127.0.0.1:5175`. If that port is occupied, Vite selects the next available port; use the URL printed at startup.

## Verification

首次安装开发工具：

```powershell
.\.venv\Scripts\python.exe -m pip install -r backend\requirements-dev.txt
```

完整质量门禁：

```powershell
.\scripts\verify.ps1
```

门禁包含 Ruff lint/format、Pyright、pytest、Python 字节码编译、后端依赖边界与环境配置模板一致性检查、Vue ESLint、Stylelint、CSS Token 与前端依赖架构检查、braces 深层嵌套安全回归、TypeScript 检查和生产构建。

开发环境默认使用 `backend/course_kg.db`，无需安装或启动独立数据库。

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
..\.venv\Scripts\python -m uvicorn app.main:app --reload
```

本地浏览器验收可直接运行 `..\scripts\setup-local-accounts.ps1` 初始化这两个账号。登录成功后，前端会把 JWT 保存在当前浏览器的 `localStorage` 中，刷新或重启开发服务不会丢失登录态；只有清理站点数据或令牌过期后才需要重新登录。

一键启动前后端：

```powershell
.\scripts\dev.ps1
```

API health check: `GET http://localhost:8000/api/health`

## Frontend

```powershell
cd frontend
pnpm install
copy .env.example .env
pnpm dev
```

Frontend default URL: `http://localhost:5173`

## Verification

首次安装开发工具：

```powershell
.\.venv\Scripts\python.exe -m pip install -r backend\requirements-dev.txt
```

完整质量门禁：

```powershell
.\scripts\verify.ps1
```

门禁包含 Ruff lint/format、Pyright、pytest、Python 字节码编译、Vue ESLint、Stylelint、CSS Token 检查、TypeScript 检查和生产构建。

开发环境默认使用 `backend/course_kg.db`，无需安装或启动独立数据库。

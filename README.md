# AI Course Knowledge Graph

课程知识图谱 MVP。核心链路：

注册登录 -> 创建课程 -> 上传资源 -> 解析分段 -> AI/规则抽取候选 -> Review -> 正式图谱 -> 搜索与学习路径。

## Backend

```powershell
cd backend
python -m venv ..\.venv
..\.venv\Scripts\python -m pip install -r requirements.txt
copy .env.example .env
..\.venv\Scripts\python -m alembic upgrade head
..\.venv\Scripts\python scripts_create_admin.py --username admin --email admin@example.com --password admin123456
..\.venv\Scripts\python -m uvicorn app.main:app --reload
```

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

门禁包含 Ruff lint/format、Pyright、pytest、Python 字节码编译、Vue ESLint、TypeScript 检查和生产构建。

开发环境默认使用 `backend/course_kg.db`，无需安装或启动独立数据库。

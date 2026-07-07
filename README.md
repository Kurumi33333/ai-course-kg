# AI Course Knowledge Graph

课程知识图谱 MVP。核心链路：

注册登录 -> 创建课程 -> 上传资源 -> 解析分段 -> AI/规则抽取候选 -> Review -> 正式图谱 -> 搜索与学习路径。

## Backend

```powershell
cd backend
python -m venv ..\.venv
..\.venv\Scripts\python -m pip install -r requirements.txt
copy .env.example .env
docker compose up -d
..\.venv\Scripts\python -m alembic upgrade head
..\.venv\Scripts\python scripts_create_admin.py --username admin --email admin@example.com --password admin123456
..\.venv\Scripts\python -m uvicorn app.main:app --reload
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

```powershell
python -m compileall backend\app
cd frontend
pnpm build
```

Docker Desktop must be running before starting MySQL.

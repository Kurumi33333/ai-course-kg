# 知序 · 课程知识图谱工作台

将讲义中的知识点与关系转为可追溯的候选，经人工审核后写入课程图谱，用于搜索和生成学习路径。

[在线演示](https://kg.theoryu.me) · [演示模式说明](frontend/PUBLIC_DEMO.md) · [开发文档](docs/dev)

![知序演示：课程讲义与候选知识点](docs/readme/zhixu-demo.jpg)

*前端运行截图，使用示例讲义和候选数据。*

## 资料如何进入图谱

| 阶段 | 依据与产物 |
| --- | --- |
| 解析 | 支持 TXT、DOCX、含可提取文本的 PDF；解析后保留原文片段 |
| 抽取 | 规则或可选语言模型生成候选知识点与关系，并关联证据 |
| 审核 | 对照证据接受或拒绝候选，只有通过的候选写入正式图谱 |
| 学习 | 浏览图谱和知识点详情，按依赖关系查看学习路径 |

技术栈：Vue、TypeScript、Vite、AntV G6；FastAPI、SQLAlchemy、Alembic、SQLite。Redis 为可选图谱缓存，不是本地启动依赖。

## 快速开始

使用 Node.js 24 与 pnpm 11.7.0；运行后端另需 Python 3.11。版本与 [CI](.github/workflows/verify.yml) 一致。

### 前端演示

```bash
cd frontend
pnpm install --frozen-lockfile
pnpm exec vite --mode demo
```

不需要账号、API Key 或 API 服务。使用预置数据模拟业务，刷新会恢复初始状态。部署静态演示使用 `pnpm build:demo`；完整项目使用普通 `pnpm build`，不要启用演示变量。

### 完整项目（Windows PowerShell）

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r backend\requirements.txt
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
Push-Location backend
..\.venv\Scripts\python -m alembic upgrade head
Pop-Location
pnpm --dir frontend install --frozen-lockfile
.\scripts\dev.ps1
```

前端默认 `http://127.0.0.1:5175`；后端健康检查为 `http://localhost:8000/api/health`。启动脚本创建的[本地测试账号](scripts/setup-local-accounts.ps1)仅用于开发。

默认是 SQLite 与规则抽取。正式环境根据[后端配置模板](backend/.env.example)设置 `ENV=production`、JWT 密钥和允许的前端来源，并在[前端配置](frontend/.env.example)设置 API 地址。模型地址及密钥只配置在后端；未启用模型时继续使用规则抽取。

## 开发检查

安装 `backend/requirements-dev.txt` 后运行 [verify.ps1](scripts/verify.ps1)。重点实现：[资料分段](backend/app/services/resource_parsing.py) · [审核决策](backend/app/services/review_decisions.py) · [图谱数据与缓存](backend/app/services/graph_service.py)。

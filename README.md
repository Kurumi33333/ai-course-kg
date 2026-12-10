# 知序 · 课程知识图谱工作台

由课程资料抽取知识点及关系，保留原文证据，经人工审核后生成可搜索的课程图谱和学习路径。

## 功能

- **资料解析：** 支持 TXT、DOCX 和有文本层的 PDF，按课程保存并切分为片段。
- **候选抽取：** 通过本地规则或可选的语言模型识别知识点和关系，并引用来源片段。
- **人工审核：** 审核者对照证据接受或拒绝候选；通过后才写入正式图谱。
- **图谱浏览：** 提供交互式图谱、关键词搜索、知识点详情及按依赖关系组织的学习路径。

## 界面预览

[在线演示](https://kg.theoryu.me) · [演示模式说明](frontend/PUBLIC_DEMO.md)

![知序演示：课程讲义与候选知识点](docs/readme/zhixu-demo.jpg)

前端实际运行截图，使用预置讲义和候选数据。

## 技术栈

Vue、TypeScript、Vite、AntV G6；Python、FastAPI、SQLAlchemy、Alembic、SQLite。Redis 用作可选图谱缓存。

## 快速开始

环境：Node.js 24、pnpm 11.7.0；运行后端另需 Python 3.11。版本与 [CI](.github/workflows/verify.yml) 一致。

### 纯前端演示

```bash
cd frontend
pnpm install --frozen-lockfile
pnpm exec vite --mode demo
```

该模式不需要账号、后端或 API Key。抽取与审核使用浏览器内的示例数据；刷新后恢复初始状态。

### 完整项目

在仓库根目录使用 Windows PowerShell：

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

启动脚本会创建本地测试账号并打开前后端进程；测试账号仅用于本地。[本地账号初始化](scripts/setup-local-accounts.ps1) · [后端环境变量](backend/.env.example)

- 前端：默认 `http://127.0.0.1:5175`，以 Vite 实际输出为准。
- 后端健康检查：`http://localhost:8000/api/health`。
- 默认使用 SQLite 与规则抽取；启用语言模型时只在后端配置模型地址、模型名和密钥。

## 文档与检查

[资源解析](backend/app/services/resource_parsing.py) · [审核决策](backend/app/services/review_decisions.py) · [图谱组件](frontend/src/components/graph/KnowledgeGraph.vue)。在虚拟环境安装 `backend/requirements-dev.txt` 后，从仓库根目录执行 [verify.ps1](scripts/verify.ps1)。

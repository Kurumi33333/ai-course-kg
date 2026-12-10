# 知序 · 课程知识图谱工作台

一张课程图谱里的「先学 A，再学 B」是怎么来的？在知序里，知识点和关系先作为候选出现，审核者可以回看讲义中的证据句，再决定要不要把它们写进正式图谱。学习者沿着的是经过审核的关系，而不是模型的一次回答。

**先试一遍：** 进入[浏览器演示](https://kg.theoryu.me)，选「计算机网络」，在审核中心对照原文查看一条候选关系，再到图谱和学习路径里找回这两个知识点。[演示模式说明](frontend/PUBLIC_DEMO.md)

![知序课程知识图谱工作台，讲义中的句子被标出并提取为候选知识点](docs/readme/zhixu-demo.jpg)

*演示模式实际运行截图 · 示例讲义，不含真实账户数据*

## 从讲义到学习路径

| 阶段 | 工作台做什么 |
| --- | --- |
| 上传资源 | 后端按课程保存资料，将正文解析为可追溯的片段 |
| 抽取候选 | 本地规则或可选的语言模型提出知识点和关系；抽取结果不会直接进入正式图谱 |
| 人工审核 | 对照原文证据，接受或拒绝候选；审核决策与正式知识的写入在后端处理 |
| 探索课程 | 在交互图中查看节点、搜索知识点，并按依赖关系浏览学习路径 |

前端使用 Vue、TypeScript 与 AntV G6；后端使用 FastAPI、SQLAlchemy 和 SQLite。Redis 仅作可选图谱缓存；不配置模型密钥仍可使用本地规则抽取。

## 不用账号或 API Key 的演示

```bash
cd frontend
pnpm install --frozen-lockfile
pnpm exec vite --mode demo
```

打开 Vite 打印的地址。页面使用浏览器内的示例课程，默认演示身份已登录；抽取结果是预置数据，刷新后恢复初始状态。

## 运行完整项目

Windows PowerShell，从仓库根目录首次初始化：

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

后端健康检查：`http://localhost:8000/api/health`。前端默认端口 `5175`，若被占用，以 Vite 输出为准。启用真实模型时只修改 [后端环境配置](backend/.env.example)。

**实现入口：** [资料分段](backend/app/services/resource_parsing.py) · [审核决策](backend/app/services/review_decisions.py) · [图谱视图](frontend/src/components/graph/KnowledgeGraph.vue)。运行完整检查前，先在虚拟环境安装 `backend/requirements-dev.txt`，再执行 [verify.ps1](scripts/verify.ps1)。

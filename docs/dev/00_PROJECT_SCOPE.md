# 项目范围与工程硬规则

## 目标
实现一个可交付的课程知识图谱 MVP：上传课程资源，解析文本，使用“本地规则 + LLM”抽取候选知识点和候选关系，进入 Review 页面人工确认后写入正式知识图谱，并提供图谱可视化、搜索和基于前置关系的学习路径提示。

首个演示课程可使用《人工智能基础》，系统结构必须支持多课程。

## 必须实现
- 注册、登录、JWT 鉴权。
- 角色：`user`、`admin`。
- admin 可分配用户角色。
- 多课程管理，所有数据按 `course_id` 隔离。
- TXT/DOCX/PDF 上传、解析、文本分段。
- AI 抽取任务，默认 hybrid 模式。
- AI 候选知识点、候选关系入候选表。
- 独立 Review 页面：确认、编辑后确认、拒绝、批量确认高置信度。
- 正式知识点和关系 CRUD。
- AntV G6 图谱展示。
- 关键词检索 + 轻量 LLM 意图识别。
- 基于“前置关系”的学习路径提示。

## 不实现
Chatbot、智能问答、在线考试、作业批改、学习画像、学习行为分析、视频学习平台、复杂后台、复杂 RBAC、Neo4j、移动端 App、PPT/OCR/视频解析作为 MVP 必需功能、AI 自动入正式表。

## 最高优先级规则
AI 抽取结果不得自动写入正式图谱。
AI 结果必须先进入候选表：
- `extraction_candidate_nodes`
- `extraction_candidate_relations`

只有 Review 后才能进入正式表：
- `knowledge_nodes`
- `knowledge_relations`

允许入正式表的候选状态：`accepted`、`edited`。
禁止入正式表的候选状态：`pending`、`rejected`。

## 权限
普通用户可查看课程、图谱、搜索、知识点详情、学习路径。
admin 额外可创建/编辑/删除课程，上传资源，发起抽取，Review，编辑节点和关系，管理用户角色。

前端负责隐藏入口，后端必须对写入接口执行 `require_admin`。

## 多课程隔离
所有课程相关核心表必须包含 `course_id`。图谱、搜索、Review、学习路径查询必须限制 `course_id`，禁止跨课程混用数据。

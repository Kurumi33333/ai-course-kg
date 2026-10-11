# Agent 分阶段开发任务（历史规划）

> 本文记录项目早期的建设顺序，不是当前架构或实现规范。当前目录、组件边界与验证方式以 `docs/dev/05_FRONTEND_SYSTEM.md`、`docs/dev/04_BACKEND_GUIDE.md` 和仓库根 `AGENTS.md` 为准；动效以 `frontend/src/design/motion-guidelines.md` 为准。

## 核心闭环
注册登录 -> 创建课程 -> 上传资源 -> 解析文本 -> AI 抽取候选 -> Review 确认 -> 正式图谱入库 -> 图谱展示 -> 搜索与学习路径。

## Phase 0: Repository and Environment
创建 `frontend/ backend/ docs/`。准备 11 份文档、前后端 `.env.example`。前后端可启动。

## Phase 1: Backend Foundation
FastAPI 初始化、CORS、配置、数据库连接、统一错误、`GET /api/health`。

## Phase 2: Auth and User Role
实现 users、注册、登录、me、users list、修改角色、JWT、bcrypt、`get_current_user`、`require_admin`、初始 admin 脚本。

## Phase 3: Course and Resource
实现 courses、course_resources、resource_segments。支持 TXT/DOCX/PDF 上传解析和分段。admin 写入，user 只读。

## Phase 4: Knowledge Graph Base
先不接 AI，实现 knowledge_nodes、knowledge_relations、手动 CRUD、Graph API、节点详情、学习路径。用测试数据验证“梯度下降 -> 神经网络”方向。

## Phase 5: Extraction Candidate Flow
先不接真实 LLM，使用 mock extraction 生成候选节点和关系，跑通候选表 -> Review -> 正式入库。Graph 不显示 pending 候选，确认后才显示。

## Phase 6: AI Hybrid Extraction
实现 local_rules、prompts、prompt_builder、llm_client、validators、normalizer、extraction_pipeline。支持分批、JSON 修复、evidence 校验、去重、置信度修正、LLM 失败降级。

## Phase 7: Frontend Core Pages
实现路由、auth store、AppLayout、AppButton、登录注册、课程列表、课程详情、资源上传、抽取任务轮询、Review 页面、Graph 页面基础展示。

## Phase 8: Graph, Search, Learning Path
完善 AntV G6、节点点击、详情面板、搜索定位、LLM intent、路径高亮、节点/关系编辑。

## Phase 9: Design System and Motion Polish（历史方案）
早期方案曾提出 `SmoothCard`、`GlassPanel`、`MotionPage` 等封装及按钮 spring。当前实现已经演进：共享原语与样式归属见前端系统指南；`motion-v` 按具体交互场景使用，不为所有按钮或页面强加动效，也不默认使用 spring。

## Phase 10: Self-Test and Delivery
检查全流程：注册、登录、admin 角色、创建课程、上传、抽取、Review、正式入库、图谱、搜索、学习路径、编辑节点、编辑关系。不得临时加入 Chatbot、考试、学习分析、复杂后台、Neo4j、OCR/PPT。

## 最小可交付标准
用户可注册登录；admin 可创建课程和上传 TXT/DOCX/PDF；后端生成 segments；admin 发起抽取；候选进入候选表；Review 可确认/编辑/拒绝；正式图谱可展示；用户可搜索定位和查看学习路径；admin 可编辑；普通用户不能写入；AI 不绕过 Review；前端统一 iOS-like + motion-v。

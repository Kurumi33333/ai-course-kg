# FastAPI 后端实现指南

## 目标
后端负责注册登录、JWT、最小 admin 权限、多课程、资源上传解析、AI 抽取任务、候选表、Review 入正式表、正式图谱 CRUD、Graph API、搜索和学习路径。

不得实现 Chatbot、在线考试、学习画像、复杂 RBAC、Neo4j、AI 自动入库。

## 分层
- `api/`：路由与 HTTP 依赖；把请求交给 service，并声明响应模型。
- `services/`：业务逻辑。
- `models/`：数据库模型。
- `contracts/`：Pydantic 请求、响应和应用 DTO；分页/成功响应 envelope 仅由 API handler 使用。
- `domain/`：业务状态、领域规则和应用错误，不依赖 FastAPI 或其他应用层。
- `core/`：配置、数据库、安全、依赖注入和时间基础设施。
- `ai/`：抽取、Prompt、LLM、校验、归一化。
- `utils/`：文件解析、文本分段。
- `tasks.py`：后台抽取任务入口。

禁止在 router 写大量业务逻辑。

## 认证
实现：`hash_password`、`verify_password`、`create_access_token`、`decode_access_token`、`get_current_user`、`require_admin`。
所有写入类接口必须用 `require_admin`。

## 文件上传解析
流程：
1. 检查 course 存在。
2. 检查 admin。
3. 校验扩展名和文件大小。
4. 保存到 `uploads/{course_id}/`。
5. 创建 resource，`parse_status=pending`。
6. 解析文本。
7. 文本分段。
8. 写入 `resource_segments`。
9. 更新 `parse_status=parsed`。

解析失败保留 resource，`parse_status=failed`，返回可读错误。

解析实现：
- TXT：utf-8，失败尝试 gbk。
- DOCX：python-docx paragraphs。
- PDF：pypdf pages extract_text，无文本则失败，不做 OCR。

分段规则：优先章节标题，否则 800-1500 中文字符，禁止空段。

## 抽取任务
必须使用 FastAPI BackgroundTasks。

接口流程：
1. `POST /api/resources/{resource_id}/extract` 查询 resource。
2. 检查 `parse_status == parsed`。
3. 创建 task，`status=running`。
4. `background_tasks.add_task(run_extraction_task, task_id)`。
5. 立即返回 task。

后台流程：
1. 读取 task、resource、segments。
2. 调用 `ai.extraction_pipeline.run`。
3. 候选 nodes 写入 `extraction_candidate_nodes`。
4. 候选 relations 写入 `extraction_candidate_relations`。
5. 成功：`completed`。
6. 失败：`failed` + `error_message`。

## Review Service
状态流只允许：
- `pending -> accepted`
- `pending -> edited`
- `pending -> rejected`

已审核候选再次提交返回 409。

确认候选节点：同课程同名正式节点存在则复用，否则创建。写 `final_node_id`、`reviewed_by`、`reviewed_at`。

编辑后确认节点：不覆盖候选原始 AI 输出；将编辑内容保存 `edited_payload`，正式节点使用编辑内容。

确认候选关系：查找 source/target 正式节点，不存在则创建最小节点；返回并保存 `auto_created_nodes`。检查 source != target、relation_type 合法、同关系不重复。

最小节点：`name` 来自 source/target，`type=概念`，`created_by_ai=true`，后续可编辑补充。

## Knowledge Service
知识点校验：course 存在、name 非空、type 合法、同课程 name 不重复、`keywords_text` 与 `keywords` 同步。

关系校验：两端节点存在且同课程、source != target、relation_type 合法、同课程同 source/target/type 不重复。

## Graph Service
`get_course_graph(course_id)` 查询正式节点和关系，转换为 G6 格式：`node-1`、`edge-1`。只返回指定课程数据。

## Learning Path
只基于 `前置关系`。方向：source 是 target 的前置知识。递归查找目标节点的上游前置节点，使用 visited 防循环，默认 `max_depth=5`。

## Search
关键词搜索字段：`name`、`description`、`chapter`、`keywords_text`。
LLM 意图识别只返回 intent + keyword，不生成自然语言回答。失败时降级关键词检索。

## 后端自测
必须检查：注册登录、权限、上传解析、BackgroundTasks 抽取、候选表、Review 入正式表、rejected 不入库、自动创建节点返回、Graph API、搜索、学习路径方向和防循环。

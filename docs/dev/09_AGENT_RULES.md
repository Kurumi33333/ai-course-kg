# Agent 开发硬规则

## 阅读顺序
先读 `00_PROJECT_SCOPE.md` 和本文，再读技术栈、数据库、API、后端、前端、AI、图谱、设计系统和阶段文档。

## 最高优先级
AI 抽取结果不得自动入正式图谱。必须先入候选表，Review 后才能写正式表。

## 技术硬规则
前端必须使用 Vue 3、TypeScript、Vite、Pinia、Tailwind、shadcn-vue、AntV G6、motion-v。后端必须使用 FastAPI、SQLite、JWT、bcrypt、SQLAlchemy/SQLModel、python-docx、pypdf、OpenAI-compatible LLM Client。

禁止 Neo4j、复杂 RBAC、Chatbot、在线考试、学习画像、移动端 App、OCR/PPT 作为 MVP 必需功能、AI 自动入库。

## 数据隔离
所有课程相关查询必须限制 course_id。禁止跨课程混用资源、候选、节点和关系。

## 权限
只有 user/admin 两类角色。所有写入接口必须 `require_admin`。前端隐藏入口不能替代后端权限。

## AI
Prompt 放在 `app/ai/prompts.py` 和 `prompt_builder.py`。LLM 输出必须 JSON 解析、修复、schema 校验、枚举校验、evidence 校验、去重、置信度修正。不得让 LLM 生成 SQL、写正式表或输出 Chatbot 答案。

## 搜索
LLM 意图检索只输出 intent + keyword。禁止返回 answer/message/assistant_response。失败降级关键词检索。

## 图谱
正式图谱只读 `knowledge_nodes`、`knowledge_relations`。G6 id 用 `node-1/edge-1`，业务 id 用 node_id/relation_id。

## 学习路径
只基于 `前置关系`。source 是前置知识，target 是目标知识。必须防循环。

## 前端组件
页面负责 API 和状态，业务组件默认不调 API。所有业务按钮必须用 AppButton。按钮 press 必须 motion-v spring。禁止 Tailwind active:scale、CSS keyframes 和业务组件自定义 spring。

## 动画
motion-v 是唯一主动画库。禁止 @formkit/auto-animate、@vueuse/motion、GSAP、anime.js。Tailwind transition 只允许颜色、边框、focus 等轻量状态。

## 设计
采用 iOS-like / Liquid Glass inspired。颜色、圆角、阴影、motion 参数必须来自设计系统 token，不得随机写。

## 实现顺序
Backend Foundation -> Auth -> Course/Resource -> Graph Base -> Candidate Flow -> AI Hybrid -> Frontend Core -> Graph/Search/Path -> Design/Motion -> Self-Test。

先跑通“上传资源 -> 抽取候选 -> Review -> 正式入库 -> 图谱展示”，不要先做复杂 UI 或 LLM 炫技。

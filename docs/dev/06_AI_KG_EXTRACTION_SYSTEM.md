# AI 知识图谱抽取系统实现指南

## 目标
完整闭环：`resource_segments -> 本地预处理 -> Prompt 构造 -> LLM 抽取 -> JSON 解析 -> 本地校验 -> 去重归一化 -> 置信度计算 -> candidate 表 -> Review`。

AI 不得直接写 `knowledge_nodes` 或 `knowledge_relations`。

## 模式
- `local`：本地规则。
- `llm`：LLM 抽取。
- `hybrid`：本地预处理 + LLM + 本地校验，默认模式。

hybrid 中 LLM 失败可降级 local，并记录 error_message；llm 模式失败则 task failed。

## 输入
来自 `resource_segments`：`id/course_id/resource_id/segment_index/title/content/position_label/char_count`。

Prompt 必须包含 `segment_index/title/position_label/content`。LLM 输出 `source_segment_index`，后端映射为 `source_segment_id`。

## 输出
候选节点：
```json
{"name":"机器学习","type":"概念","chapter":"机器学习基础","description":"...","keywords":["人工智能"],"confidence":0.92,"evidence_text":"机器学习是人工智能的重要分支","source_segment_index":0}
```

候选关系：
```json
{"source":"机器学习","target":"监督学习","relation_type":"包含关系","confidence":0.9,"evidence_text":"机器学习通常包括监督学习","source_segment_index":0}
```

固定类型：`概念/算法/模型/应用/章节`。
固定关系：`包含关系/前置关系/相关关系/应用关系`。

## 文本预处理
实现 `preprocess_segments`、`match_terms`、`extract_title_candidates`。
清洗：多余空格、重复空行、页眉页脚、过短无意义段。不要改变专业术语。

标题识别：`第x章`、`第x节`、`x.x`、`x.x.x`、`一、`、`（一）`、`1.`、`1.1`。

## 知识点候选来源
A. 章节标题识别：type=章节，confidence=0.85。
B. 术语表匹配：confidence=0.65-0.8。
C. 高频名词短语：confidence=0.55-0.7。
D. LLM 语义抽取。
E. 已有正式知识点反向匹配。

术语表示例：人工智能、机器学习、监督学习、无监督学习、强化学习、分类、回归、聚类、神经网络、感知机、激活函数、损失函数、梯度下降、搜索算法、启发式搜索、知识表示、自然语言处理、词向量、文本分类、计算机视觉、专家系统。

## 知识点类型判定
- 章节：来自标题结构或匹配章节模式。
- 算法：包含“算法、搜索、下降、分类、聚类、回归、优化”，或描述步骤、流程、优化方法。
- 模型：包含“模型、网络、结构、感知机、神经网络”，或描述参数、训练、结构。
- 应用：出现在“应用于、用于、场景、案例、任务”语境中。
- 概念：无法归入以上类型的课程知识名词。

LLM 类型必须被本地规则二次校验。

## 关系识别
包含关系：`X 包括 A/B/C`、`X 分为 A/B/C`、`X 由 A/B/C 组成`。方向 X -> A/B/C。confidence 0.8-0.9。

前置关系：`学习 X 之前需要 Y`、`理解 X 需要先学习 Y`、`Y 是 X 的基础`、`X 依赖 Y`。方向必须是 Y -> X。confidence 0.8-0.9。

相关关系：同段共现、同标题反复出现、“相关/联系/对比/类似”。方向按出现顺序，confidence 0.5-0.7。

应用关系：`X 用于 Y`、`X 应用于 Y`、`X 常见应用包括 Y`。方向 X -> Y，confidence 0.7-0.85。

## Prompt 总原则
只基于输入文本；不得补充常识；只输出 JSON；不得 Markdown；不得解释；不得自由创造枚举；每条结果必须有 evidence_text；evidence_text 必须来自原文。

## System Prompt
```txt
你是课程知识图谱抽取助手。
你的任务是从给定课程文本中抽取候选知识点和候选知识关系。
只能基于输入文本抽取，不得补充常识或课程外知识。
只能输出一个 JSON 对象，不得输出 Markdown、解释或总结。
JSON 顶层必须包含 nodes 和 relations。
知识点类型只能是：概念、算法、模型、应用、章节。
关系类型只能是：包含关系、前置关系、相关关系、应用关系。
每个知识点必须包含 name,type,chapter,description,keywords,confidence,evidence_text,source_segment_index。
每条关系必须包含 source,target,relation_type,confidence,evidence_text,source_segment_index。
evidence_text 必须是输入文本中的原句或短语。找不到 evidence_text 就不要输出。
confidence 必须是 0 到 1。
如果没有可抽取内容，返回 {"nodes":[],"relations":[]}。
```

## User Prompt 模板
```txt
请从以下课程文本中抽取候选知识点和候选知识关系。
课程名称：{{course_name}}
资源名称：{{resource_name}}
batch_index: {{batch_index}}
输入片段：{{segments_text}}
请严格输出 JSON，不要输出 JSON 以外的任何内容。
```

## Few-shot 要点
必须在 Prompt 或代码注释中保留三个示例：包含关系、前置关系、应用关系。前置关系示例必须明确：文本“理解神经网络之前需要掌握梯度下降”输出“梯度下降 -> 神经网络，前置关系”。

## Prompt 文件
`app/ai/prompts.py` 包含：`PROMPT_VERSION`、`KNOWLEDGE_EXTRACTION_SYSTEM_PROMPT`、`KNOWLEDGE_EXTRACTION_USER_PROMPT_TEMPLATE`、`JSON_REPAIR_SYSTEM_PROMPT`、`JSON_REPAIR_USER_PROMPT_TEMPLATE`、`SEARCH_INTENT_SYSTEM_PROMPT`、`SEARCH_INTENT_USER_PROMPT_TEMPLATE`。

`app/ai/prompt_builder.py` 构造 messages，Prompt 不得散落在 service 中。

## LLM Client
`app/ai/llm_client.py` 实现：`extract_knowledge_graph(messages)`、`repair_json(raw_output)`、`parse_search_intent(messages)`。使用 OpenAI-compatible Chat Completions API。temperature=0.2。不得硬编码 key 和厂商。

## 分批策略
每批 3-5 segments，或 content 总长度不超过 6000 中文字符。每批保留 segment_index。同一 task 下统一去重，不同 task 不自动合并 candidate。

## JSON 解析和修复
先 json.loads；失败则提取第一个 JSON 对象；仍失败则调用 JSON 修复 Prompt，最多一次；修复失败则 batch 失败。hybrid 可降级 local，llm 任务 failed。

## 本地校验
节点：name 非空、长度 <=255、type 合法、confidence 0-1、source_segment_index 存在、evidence_text 非空。
关系：source/target 非空、source != target、relation_type 合法、confidence 0-1、source_segment_index 存在、evidence_text 非空。

## evidence_text
必须非空，长度建议 8-200 字；优先要求是 segment.content 子串；否则标准化空格和全角半角再匹配；仍不匹配 confidence -0.2；关系缺 evidence 直接丢弃。

## 去重归一化
normalize_node_name：trim、统一括号、连续空格、末尾标点、包裹书名号、英文 lower。
禁止过度合并：神经网络、人工神经网络、卷积神经网络不能自动合并。
节点同 normalized_name 合并。关系同 normalized_source + normalized_target + relation_type 合并。保留最高 confidence，keywords 合并去重。

## 置信度修正
命中术语表 +0.05；出现在标题 +0.05；evidence 匹配 +0.05；evidence 不匹配 -0.2；名称过长 -0.1；明确句式 +0.05。最终 clamp 到 0-1。

## 候选入库
节点写入：task_id、course_id、resource_id、source_segment_id、name、type、chapter、description、keywords、keywords_text、confidence、evidence_text、status=pending。
关系写入：task_id、course_id、resource_id、source_segment_id、source_name、target_name、relation_type、confidence、evidence_text、status=pending。

## 搜索意图 Prompt
LLM 只输出：`intent`、`keyword`。intent 只能是 `keyword_search/prerequisite_search/successor_search/related_search/application_search`。无法判断时用 keyword_search。不得回答问题。

示例：
- “学神经网络之前要学什么？” -> `prerequisite_search` + `神经网络`
- “学完梯度下降之后可以学什么？” -> `successor_search` + `梯度下降`
- “自然语言处理有哪些应用？” -> `application_search` + `自然语言处理`

## 自测
测试 TXT/DOCX/PDF、合法 JSON、Markdown 包裹 JSON、非法 JSON 修复、非法类型拦截、source=target 丢弃、前置方向正确、重复合并、evidence 展示、候选不进正式表、Review 后才入库、搜索意图失败降级。

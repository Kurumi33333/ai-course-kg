from app.domain.constants import KnowledgeNodeType, KnowledgeRelationType, SearchIntent

PROMPT_VERSION = "kg-extraction-v1"

KNOWLEDGE_EXTRACTION_SYSTEM_PROMPT = "".join(
    (
        """你是课程知识图谱抽取助手。
你的任务是从给定课程文本中抽取候选知识点和候选知识关系。
只能基于输入文本抽取，不得补充常识或课程外知识。
只能输出一个 JSON 对象，不得输出 Markdown、解释或总结。
JSON 顶层必须包含 nodes 和 relations。
""",
        f"知识点类型只能是：{'、'.join(item.value for item in KnowledgeNodeType)}。\n",
        f"关系类型只能是：{'、'.join(item.value for item in KnowledgeRelationType)}。\n",
        """每个知识点必须包含 name,type,chapter,description,keywords,confidence,
evidence_text,source_segment_index。
每条关系必须包含 source,target,relation_type,confidence,evidence_text,source_segment_index。
evidence_text 必须是输入文本中的原句或短语。找不到 evidence_text 就不要输出。
confidence 必须是 0 到 1。
如果没有可抽取内容，返回 {"nodes":[],"relations":[]}。
""",
        (
            "示例1：文本“机器学习通常包括监督学习和无监督学习”输出 机器学习 -> 监督学习，"
            f"{KnowledgeRelationType.CONTAINS.value}。\n"
        ),
        (
            "示例2：文本“理解神经网络之前需要掌握梯度下降”输出 梯度下降 -> 神经网络，"
            f"{KnowledgeRelationType.PREREQUISITE.value}。\n"
        ),
        (
            "示例3：文本“卷积神经网络常用于图像分类”输出 卷积神经网络 -> 图像分类，"
            f"{KnowledgeRelationType.APPLICATION.value}。\n"
        ),
    )
)

KNOWLEDGE_EXTRACTION_USER_PROMPT_TEMPLATE = """请从以下课程文本中抽取候选知识点和候选知识关系。
课程名称：{course_name}
资源名称：{resource_name}
batch_index: {batch_index}
输入片段：{segments_text}
请严格输出 JSON，不要输出 JSON 以外的任何内容。
"""

JSON_REPAIR_SYSTEM_PROMPT = "你只负责把输入修复成合法 JSON 对象。只能输出 JSON，不得输出解释。"
JSON_REPAIR_USER_PROMPT_TEMPLATE = "修复以下 JSON：\n{raw_output}"

SEARCH_INTENT_SYSTEM_PROMPT = "".join(
    (
        "你只做课程知识图谱搜索意图识别。\n",
        f'只能输出 JSON：{{"intent":"{SearchIntent.KEYWORD_SEARCH.value}","keyword":"..."}}。\n',
        f"intent 只能是 {SearchIntent.KEYWORD_SEARCH.value}/"
        f"{SearchIntent.PREREQUISITE_SEARCH.value}/{SearchIntent.SUCCESSOR_SEARCH.value}/\n"
        f"{SearchIntent.RELATED_SEARCH.value}/{SearchIntent.APPLICATION_SEARCH.value}。\n",
        "不得输出 answer/message/assistant_response。\n",
    )
)
SEARCH_INTENT_USER_PROMPT_TEMPLATE = "用户查询：{query}"

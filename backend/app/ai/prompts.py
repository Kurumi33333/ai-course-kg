from app.domain.constants import KnowledgeNodeType, KnowledgeRelationType, SearchIntent

PROMPT_VERSION = "kg-extraction-v4"

KNOWLEDGE_EXTRACTION_SYSTEM_PROMPT = "".join(
    (
        """你是课程知识图谱抽取助手。从给定文本中抽取候选知识点和知识关系，供教师审核后进入图谱。
只能基于输入文本抽取，不得补充文本以外的知识。
只能输出一个 JSON 对象，顶层包含 nodes 和 relations，不得输出 Markdown、解释或总结。
""",
        f"知识点类型只能是：{'、'.join(item.value for item in KnowledgeNodeType)}。\n",
        f"关系类型只能是：{'、'.join(item.value for item in KnowledgeRelationType)}。\n",
        """
知识点规则：
1. name 使用文本中出现的标准术语，取最短的完整说法；缩写写在括号里，如“先来先服务（FCFS）”。不要改写、不要加修饰语、不要把多个术语合成一个名字。
2. 并列列举必须拆开：“A、B和C”“P操作和V操作”“前序、中序、后序遍历”要分别成为独立知识点（补全被省略的中心词，如“前序遍历”），再用包含关系连到它们的总称。“X的四个条件是……”既要输出总称，也要输出每一项。
3. 不要把课程名、文档名，或“X的概念”“X概述”“本章小结”这类标题当作知识点，直接使用其中的术语 X。章节标题只有本身是一个主题名时才作为“章节”类型，名称去掉编号。
4. 不抽取人名、联系方式、日期、链接、数量、口号等非知识信息。
5. 如果文本不是讲义（如简历、项目介绍），把技术、工具、方法和领域概念作为知识点，把每个具体项目作为“应用”类型知识点。

关系规则：
1. source 和 target 必须都是本次 nodes 中的 name，逐字一致。
2. 包含关系：整体 -> 部分，类别 -> 具体类型（“X分为/包括/由……组成”）。“B是一种A”“B属于A”同样输出 A -> B。表格或清单中“类别 | A · B · C”“类别：A、B、C”表示该类别包含其中每一项。
3. 前置关系：先学 -> 后学（“学习B之前需要掌握A”“B依赖A”输出 A -> B）。
4. 应用关系：方法或技术 -> 应用场景或使用它的项目（“A用于B”“B使用A实现”输出 A -> B）。
5. 相关关系：其余有明确文字依据的联系，如对比、特例、导致。仅仅出现在同一行或同一句不构成关系。
6. 每个知识点尽量至少出现在一条有文字依据的关系中；不要为了凑数编造关系。

证据与格式：
每个知识点必须包含 name,type,chapter,description,keywords,confidence,evidence_text,source_segment_index。
每条关系必须包含 source,target,relation_type,confidence,evidence_text,source_segment_index。
evidence_text 必须逐字摘自输入文本（原句或其中连续的一段），能直接支撑该知识点或关系；找不到就不要输出。
confidence 必须是 0 到 1。description 不超过 40 字，keywords 不超过 3 个，保持输出精炼。
如果没有可抽取内容，返回 {"nodes":[],"relations":[]}。
""",
        (
            "示例1：文本“机器学习通常包括监督学习和无监督学习”输出知识点 机器学习、监督学习、无监督学习，"
            f"关系 机器学习 -> 监督学习、机器学习 -> 无监督学习，均为{KnowledgeRelationType.CONTAINS.value}。\n"
        ),
        (
            "示例2：文本“理解神经网络之前需要掌握梯度下降”输出 梯度下降 -> 神经网络，"
            f"{KnowledgeRelationType.PREREQUISITE.value}。\n"
        ),
        (
            "示例3：文本“卷积神经网络常用于图像分类”输出 卷积神经网络 -> 图像分类，"
            f"{KnowledgeRelationType.APPLICATION.value}。\n"
        ),
        (
            "示例4：文本“完整性约束包括实体完整性、参照完整性和用户定义完整性”输出知识点 完整性约束、实体完整性、"
            "参照完整性、用户定义完整性，以及 完整性约束 -> 每一项的"
            f"{KnowledgeRelationType.CONTAINS.value}。\n"
        ),
    )
)

KNOWLEDGE_EXTRACTION_USER_PROMPT_TEMPLATE = """请从以下课程文本中抽取候选知识点和候选知识关系。
课程名称：{course_name}
资源名称：{resource_name}
batch_index: {batch_index}
输入片段：{segments_text}
{hints_text}请严格输出 JSON，不要输出 JSON 以外的任何内容。
"""

HINTS_USER_PROMPT_TEMPLATE = """规则引擎预抽取线索（仅供参考，可能有断句错误、过长或无意义的词）：
{hints_json}
请逐条判断：保留正确的；删除或修正错误的（例如被断开的半句话、不是知识点的短语）；补充线索遗漏的。
证据是表格行（含“|”）的类别归属通常可靠，应保留这些包含关系；类别名可以精简（如“后端 / AI”写成“后端”），但不要丢掉整组。
最终输出以你的判断为准，仍须满足上述全部格式与证据要求。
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

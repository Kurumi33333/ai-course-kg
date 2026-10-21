import re

from app.ai.normalizer import clamp_confidence
from app.ai.types import ExtractionResult, NodeCandidate, RelationCandidate, SegmentPayload
from app.domain.constants import KnowledgeNodeType, KnowledgeRelationType

TERMS = [
    "人工智能",
    "机器学习",
    "监督学习",
    "无监督学习",
    "强化学习",
    "分类",
    "回归",
    "聚类",
    "神经网络",
    "感知机",
    "激活函数",
    "损失函数",
    "梯度下降",
    "搜索算法",
    "启发式搜索",
    "知识表示",
    "自然语言处理",
    "词向量",
    "文本分类",
    "计算机视觉",
    "专家系统",
]

TITLE_RE = re.compile(
    r"^(第[一二三四五六七八九十\d]+[章节]|[一二三四五六七八九十]+、|（[一二三四五六七八九十]+）|\d+(?:\.\d+)*)"
)


def infer_type(name: str, content: str = "") -> str:
    text = name + content[:120]
    if TITLE_RE.match(name):
        return KnowledgeNodeType.CHAPTER.value
    if any(key in text for key in ["算法", "搜索", "下降", "分类", "聚类", "回归", "优化"]):
        return KnowledgeNodeType.ALGORITHM.value
    if any(key in text for key in ["模型", "网络", "结构", "感知机", "神经网络"]):
        return KnowledgeNodeType.MODEL.value
    if any(key in text for key in ["应用于", "用于", "场景", "案例", "任务"]):
        return KnowledgeNodeType.APPLICATION.value
    return KnowledgeNodeType.CONCEPT.value


def preprocess_segments(segments: list[SegmentPayload]) -> list[SegmentPayload]:
    cleaned: list[SegmentPayload] = []
    for seg in segments:
        content = re.sub(r"\s+", " ", seg["content"]).strip()
        if len(content) >= 8:
            item: SegmentPayload = {**seg, "content": content}
            cleaned.append(item)
    return cleaned


def extract_title_candidates(segments: list[SegmentPayload]) -> list[NodeCandidate]:
    nodes: list[NodeCandidate] = []
    for seg in segments:
        title = seg.get("title")
        if title:
            nodes.append(
                {
                    "name": title,
                    "type": KnowledgeNodeType.CHAPTER.value,
                    "chapter": title,
                    "description": title,
                    "keywords": [title],
                    "confidence": 0.85,
                    "evidence_text": title,
                    "source_segment_index": seg["segment_index"],
                }
            )
    return nodes


def match_terms(segments: list[SegmentPayload]) -> list[NodeCandidate]:
    nodes: list[NodeCandidate] = []
    for seg in segments:
        content = seg["content"]
        title = seg["title"]
        for term in TERMS:
            if term in content:
                nodes.append(
                    {
                        "name": term,
                        "type": infer_type(term, content),
                        "chapter": title,
                        "description": None,
                        "keywords": [term],
                        "confidence": 0.75 if title and term in title else 0.68,
                        "evidence_text": _sentence_with(content, term),
                        "source_segment_index": seg["segment_index"],
                    }
                )
    return nodes


def extract_relations(segments: list[SegmentPayload]) -> list[RelationCandidate]:
    relations: list[RelationCandidate] = []
    for seg in segments:
        content = seg["content"]
        for match in re.finditer(r"([^。；;]{2,20})(?:包括|分为|由)([^。；;]{2,80})", content):
            source = _clean_name(match.group(1))
            for target in re.split(r"[、,，和及与]", match.group(2)):
                target = _clean_name(target)
                if source and target and source != target:
                    relations.append(
                        _rel(
                            source,
                            target,
                            KnowledgeRelationType.CONTAINS.value,
                            0.84,
                            match.group(0),
                            seg,
                        )
                    )
        for match in re.finditer(
            r"(?:理解|学习)([^。；;]{2,20})(?:之前需要|需要先)(?:掌握|学习|理解)?([^。；;]{2,20})",
            content,
        ):
            target = _clean_name(match.group(1))
            source = _clean_name(match.group(2))
            if source and target and source != target:
                relations.append(
                    _rel(
                        source,
                        target,
                        KnowledgeRelationType.PREREQUISITE.value,
                        0.86,
                        match.group(0),
                        seg,
                    )
                )
        for match in re.finditer(r"([^。；;]{2,20})(?:是)([^。；;]{2,20})(?:的基础)", content):
            source = _clean_name(match.group(1))
            target = _clean_name(match.group(2))
            if source and target and source != target:
                relations.append(
                    _rel(
                        source,
                        target,
                        KnowledgeRelationType.PREREQUISITE.value,
                        0.84,
                        match.group(0),
                        seg,
                    )
                )
        for match in re.finditer(r"([^。；;]{2,20})(?:用于|应用于)([^。；;]{2,30})", content):
            source = _clean_name(match.group(1))
            target = _clean_name(match.group(2))
            if source and target and source != target:
                relations.append(
                    _rel(
                        source,
                        target,
                        KnowledgeRelationType.APPLICATION.value,
                        0.8,
                        match.group(0),
                        seg,
                    )
                )
    return relations


LIST_ROW_RE = re.compile(r"^([^|｜。]{1,20}?)\s*[|｜]\s*(.+)$")
LIST_ITEM_SPLIT_RE = re.compile(r"\s*[·•、,，/;；]\s*")


def extract_list_rows(segments: list[SegmentPayload]) -> ExtractionResult:
    """Table/list rows such as "前端开发 | React · Vue 3 · TypeScript": a category and its items.

    Runs on the raw text because the row structure lives in line breaks.
    """
    nodes: list[NodeCandidate] = []
    relations: list[RelationCandidate] = []
    for seg in segments:
        for line in seg["content"].splitlines():
            line = line.strip()
            match = LIST_ROW_RE.match(line)
            if not match:
                continue
            category = _clean_name(match.group(1))
            items = [item.strip() for item in LIST_ITEM_SPLIT_RE.split(match.group(2))]
            items = [item for item in items if 0 < len(item) <= 30 and "。" not in item]
            if not category or len(items) < 2:
                continue
            for name in [category, *items]:
                nodes.append(
                    {
                        "name": name,
                        "type": KnowledgeNodeType.CONCEPT.value,
                        "chapter": seg["title"],
                        "description": None,
                        "keywords": [],
                        "confidence": 0.7,
                        "evidence_text": line,
                        "source_segment_index": seg["segment_index"],
                    }
                )
            for item in items:
                if item != category:
                    relations.append(
                        _rel(category, item, KnowledgeRelationType.CONTAINS.value, 0.78, line, seg)
                    )
    return {"nodes": nodes, "relations": relations}


def run_local_extraction(segments: list[SegmentPayload]) -> ExtractionResult:
    rows = extract_list_rows(segments)
    segments = preprocess_segments(segments)
    return {
        "nodes": extract_title_candidates(segments) + match_terms(segments) + rows["nodes"],
        "relations": extract_relations(segments) + rows["relations"],
    }


def _rel(
    source: str,
    target: str,
    relation_type: str,
    confidence: float,
    evidence: str,
    seg: SegmentPayload,
) -> RelationCandidate:
    return {
        "source": source,
        "target": target,
        "relation_type": relation_type,
        "confidence": clamp_confidence(confidence),
        "evidence_text": evidence.strip(),
        "source_segment_index": seg["segment_index"],
    }


def _sentence_with(content: str, term: str) -> str:
    for sentence in re.split(r"[。！？!?；;]\s*", content):
        if term in sentence:
            return sentence.strip()[:200]
    return term


def _clean_name(value: str) -> str:
    value = re.sub(
        r"^(，|。|、|和|与|及|其|其中|通常|一般|主要|可以|能够|是|的)+", "", value.strip()
    )
    value = re.sub(r"(等|以及|包括|组成)$", "", value)
    return value.strip(" ：:，,。；;、")

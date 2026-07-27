import re

from app.ai.normalizer import clamp_confidence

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
        return "章节"
    if any(key in text for key in ["算法", "搜索", "下降", "分类", "聚类", "回归", "优化"]):
        return "算法"
    if any(key in text for key in ["模型", "网络", "结构", "感知机", "神经网络"]):
        return "模型"
    if any(key in text for key in ["应用于", "用于", "场景", "案例", "任务"]):
        return "应用"
    return "概念"


def preprocess_segments(segments: list[dict]) -> list[dict]:
    cleaned = []
    for seg in segments:
        content = re.sub(r"\s+", " ", seg["content"]).strip()
        if len(content) >= 8:
            item = dict(seg)
            item["content"] = content
            cleaned.append(item)
    return cleaned


def extract_title_candidates(segments: list[dict]) -> list[dict]:
    nodes = []
    for seg in segments:
        title = seg.get("title")
        if title:
            nodes.append(
                {
                    "name": title,
                    "type": "章节",
                    "chapter": title,
                    "description": title,
                    "keywords": [title],
                    "confidence": 0.85,
                    "evidence_text": title,
                    "source_segment_index": seg["segment_index"],
                }
            )
    return nodes


def match_terms(segments: list[dict]) -> list[dict]:
    nodes = []
    for seg in segments:
        content = seg["content"]
        for term in TERMS:
            if term in content:
                nodes.append(
                    {
                        "name": term,
                        "type": infer_type(term, content),
                        "chapter": seg.get("title"),
                        "description": None,
                        "keywords": [term],
                        "confidence": 0.75 if seg.get("title") and term in seg["title"] else 0.68,
                        "evidence_text": _sentence_with(content, term),
                        "source_segment_index": seg["segment_index"],
                    }
                )
    return nodes


def extract_relations(segments: list[dict]) -> list[dict]:
    relations = []
    for seg in segments:
        content = seg["content"]
        for match in re.finditer(r"([^。；;]{2,20})(?:包括|分为|由)([^。；;]{2,80})", content):
            source = _clean_name(match.group(1))
            for target in re.split(r"[、,，和及与]", match.group(2)):
                target = _clean_name(target)
                if source and target and source != target:
                    relations.append(_rel(source, target, "包含关系", 0.84, match.group(0), seg))
        for match in re.finditer(
            r"(?:理解|学习)([^。；;]{2,20})(?:之前需要|需要先)(?:掌握|学习|理解)?([^。；;]{2,20})",
            content,
        ):
            target = _clean_name(match.group(1))
            source = _clean_name(match.group(2))
            if source and target and source != target:
                relations.append(_rel(source, target, "前置关系", 0.86, match.group(0), seg))
        for match in re.finditer(r"([^。；;]{2,20})(?:是)([^。；;]{2,20})(?:的基础)", content):
            source = _clean_name(match.group(1))
            target = _clean_name(match.group(2))
            if source and target and source != target:
                relations.append(_rel(source, target, "前置关系", 0.84, match.group(0), seg))
        for match in re.finditer(r"([^。；;]{2,20})(?:用于|应用于)([^。；;]{2,30})", content):
            source = _clean_name(match.group(1))
            target = _clean_name(match.group(2))
            if source and target and source != target:
                relations.append(_rel(source, target, "应用关系", 0.8, match.group(0), seg))
    return relations


def run_local_extraction(segments: list[dict]) -> dict:
    segments = preprocess_segments(segments)
    return {
        "nodes": extract_title_candidates(segments) + match_terms(segments),
        "relations": extract_relations(segments),
    }


def _rel(
    source: str, target: str, relation_type: str, confidence: float, evidence: str, seg: dict
) -> dict:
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

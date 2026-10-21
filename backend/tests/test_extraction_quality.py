"""Regression tests for the structure the extraction quality work depends on."""

import asyncio
from pathlib import Path

import pytest
from docx import Document

from app.ai import extraction_pipeline as pipeline
from app.ai.local_rules import extract_list_rows
from app.ai.types import SegmentPayload
from app.utils.file_parser import parse_text_file
from app.utils.text_splitter import split_text


def test_docx_keeps_tables_and_marks_headings(tmp_path: Path) -> None:
    doc = Document()
    doc.add_heading("2.6 死锁", level=2)
    doc.add_paragraph("死锁是多个进程互相等待的僵局。")
    bold = doc.add_paragraph().add_run("技术能力 TECH STACK")
    bold.bold = True
    table = doc.add_table(rows=1, cols=2)
    table.rows[0].cells[0].text = "前端开发"
    table.rows[0].cells[1].text = "React · Vue 3"
    path = tmp_path / "sample.docx"
    doc.save(str(path))

    text = parse_text_file(str(path), "docx")

    assert "## 2.6 死锁" in text
    assert "## 技术能力 TECH STACK" in text
    assert "前端开发 | React · Vue 3" in text


def test_split_text_cuts_markdown_and_glued_numbered_headings() -> None:
    text = (
        "# 第3章 数据结构\n\n## 3.1 线性表\n线性表是有限序列。\n"
        "3.2 栈和队列\n栈是后进先出的线性表。"
    )

    segments = split_text(text)

    assert [segment["title"] for segment in segments] == [
        "第3章 数据结构",
        "3.1 线性表",
        "3.2 栈和队列",
    ]
    assert not any("#" in segment["content"] for segment in segments)


def test_list_rows_become_category_hints_with_literal_evidence() -> None:
    segments: list[SegmentPayload] = [
        {
            "segment_index": 0,
            "title": "技术能力",
            "content": "前端开发 | React · Vue 3 · TypeScript\n中断 | 中断是处理紧急事件的机制。",
            "position_label": "1",
        }
    ]

    result = extract_list_rows(segments)

    pairs = [(rel["source"], rel["target"]) for rel in result["relations"]]
    assert pairs == [("前端开发", "React"), ("前端开发", "Vue 3"), ("前端开发", "TypeScript")]
    assert all(rel["evidence_text"] in segments[0]["content"] for rel in result["relations"])


SEGMENT_TEXT = "时间片轮转（RR）常用于分时系统。数据结构课程介绍栈。"
SEGMENTS: list[SegmentPayload] = [
    {"segment_index": 0, "title": None, "content": SEGMENT_TEXT, "position_label": "1"}
]


def _node(name: str, evidence: str) -> dict[str, object]:
    return {
        "name": name,
        "type": "概念",
        "confidence": 0.9,
        "evidence_text": evidence,
        "source_segment_index": 0,
    }


def _rel(source: str, target: str, evidence: str) -> dict[str, object]:
    return {
        "source": source,
        "target": target,
        "relation_type": "应用关系",
        "confidence": 0.9,
        "evidence_text": evidence,
        "source_segment_index": 0,
    }


def test_relation_ends_resolve_to_nodes_and_drop_course_or_invented_ends(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def fake_llm(*_args, **_kwargs):
        return {
            "nodes": [
                _node("时间片轮转（RR）", "时间片轮转（RR）"),
                _node("时间片轮转", "时间片轮转"),
                _node("分时系统", "分时系统"),
                _node("数据结构", "数据结构"),
            ],
            "relations": [
                _rel("时间片轮转", "分时系统", "时间片轮转（RR）常用于分时系统"),
                _rel("数据结构", "栈", "数据结构课程介绍栈"),
                _rel("量子调度", "分时系统", "常用于分时系统"),
            ],
        }

    monkeypatch.setattr(pipeline, "_run_llm", fake_llm)

    result, warning = asyncio.run(pipeline.run("数据结构", "ds.txt", SEGMENTS, "llm"))

    assert warning is None
    assert [node["name"] for node in result["nodes"]] == ["时间片轮转（RR）", "分时系统"]
    assert [(rel["source"], rel["target"]) for rel in result["relations"]] == [
        ("时间片轮转（RR）", "分时系统")
    ]

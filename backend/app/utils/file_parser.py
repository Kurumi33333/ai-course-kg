from pathlib import Path

from docx import Document
from docx.document import Document as DocxDocument
from docx.oxml.ns import qn
from docx.table import Table
from docx.text.paragraph import Paragraph
from pypdf import PdfReader


class FileParseError(ValueError):
    """An uploaded file is readable but its contents cannot be parsed."""


def parse_text_file(path: str, file_type: str) -> str:
    suffix = file_type.lower().lstrip(".")
    if suffix == "txt":
        raw = Path(path).read_bytes()
        try:
            return raw.decode("utf-8")
        except UnicodeDecodeError:
            try:
                return raw.decode("gbk")
            except UnicodeDecodeError as exc:
                raise FileParseError("Text file must use UTF-8 or GBK encoding") from exc
    if suffix == "docx":
        try:
            return _docx_text(Document(path))
        except OSError:
            raise
        except Exception as exc:
            raise FileParseError("DOCX file is invalid or unreadable") from exc
    if suffix == "pdf":
        try:
            reader = PdfReader(path)
            text = "\n".join(page.extract_text() or "" for page in reader.pages).strip()
        except OSError:
            raise
        except Exception as exc:
            raise FileParseError("PDF file is invalid or unreadable") from exc
        if not text:
            raise FileParseError("PDF has no extractable text")
        return text
    raise FileParseError("Unsupported file type")


HEADING_MAX_CHARS = 40
SENTENCE_END = ("。", "；", "！", "？", ".", ";", "!", "?", "：", ":")


def _docx_text(doc: DocxDocument) -> str:
    """Body text in reading order: paragraphs and tables, headings marked as `## title`.

    Tables matter (resumes and term lists often live in them), and marking headings lets
    the splitter cut sections instead of hard-splitting one long block mid-sentence.
    """
    lines: list[str] = []
    for child in doc.element.body.iterchildren():
        if child.tag == qn("w:p"):
            paragraph = Paragraph(child, doc)
            text = paragraph.text.strip()
            if not text:
                continue
            if _is_docx_heading(paragraph, text):
                lines.extend(["", f"## {text}"])
            else:
                lines.append(text)
        elif child.tag == qn("w:tbl"):
            lines.append("")
            for row in Table(child, doc).rows:
                cells: list[str] = []
                for cell in row.cells:
                    value = " ".join(cell.text.split())
                    # Merged cells repeat their text once per spanned column.
                    if value and value not in cells:
                        cells.append(value)
                if cells:
                    lines.append(" | ".join(cells))
            lines.append("")
    return "\n".join(lines).strip()


def _is_docx_heading(paragraph: Paragraph, text: str) -> bool:
    style = (paragraph.style.name if paragraph.style is not None else "") or ""
    if style.lower().startswith(("heading", "title")) or style.startswith("标题"):
        return True
    # Unstyled documents (e.g. resumes) mark section titles by bolding a short line.
    runs = [run for run in paragraph.runs if run.text.strip()]
    return (
        bool(runs)
        and all(run.bold for run in runs)
        and len(text) <= HEADING_MAX_CHARS
        and not text.endswith(SENTENCE_END)
    )

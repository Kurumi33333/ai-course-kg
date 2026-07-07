from pathlib import Path

from docx import Document
from pypdf import PdfReader


def parse_text_file(path: str, file_type: str) -> str:
    suffix = file_type.lower().lstrip(".")
    if suffix == "txt":
        raw = Path(path).read_bytes()
        try:
            return raw.decode("utf-8")
        except UnicodeDecodeError:
            return raw.decode("gbk")
    if suffix == "docx":
        doc = Document(path)
        return "\n".join(p.text.strip() for p in doc.paragraphs if p.text.strip())
    if suffix == "pdf":
        reader = PdfReader(path)
        text = "\n".join(page.extract_text() or "" for page in reader.pages).strip()
        if not text:
            raise ValueError("PDF has no extractable text")
        return text
    raise ValueError("Unsupported file type")

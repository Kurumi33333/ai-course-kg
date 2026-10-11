from pathlib import Path

from docx import Document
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
            doc = Document(path)
            return "\n".join(p.text.strip() for p in doc.paragraphs if p.text.strip())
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

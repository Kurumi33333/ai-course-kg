"""Pure text projections used by knowledge persistence and search."""


def keywords_text(keywords: list[str] | None) -> str | None:
    if not keywords:
        return None
    deduped: list[str] = []
    seen: set[str] = set()
    for item in keywords:
        value = item.strip()
        if value and value not in seen:
            seen.add(value)
            deduped.append(value)
    return ",".join(deduped) if deduped else None

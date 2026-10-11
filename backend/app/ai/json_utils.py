from typing import cast


def as_json_object(value: object) -> dict[str, object] | None:
    if not isinstance(value, dict):
        return None
    raw_object = cast(dict[object, object], value)
    if not all(isinstance(key, str) for key in raw_object):
        return None
    return cast(dict[str, object], raw_object)


def as_json_array(value: object) -> list[object] | None:
    if not isinstance(value, list):
        return None
    return cast(list[object], value)

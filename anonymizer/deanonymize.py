"""Deterministic restoration of exact and LLM-altered placeholders."""

from __future__ import annotations

import re

from .mapping import Mapping


_PLACEHOLDER_BODY = r"(?P<label>[A-Z_]+)_(?P<number>\d+)"
_PLACEHOLDER_RE = re.compile(rf"\[{_PLACEHOLDER_BODY}\]", re.IGNORECASE)
_TOLERANT_RE = re.compile(
    rf"(?:\[\s*(?:[^\[\]\d_]{{1,80}}?\s+)?|\b){_PLACEHOLDER_BODY}\s*\]?",
    re.IGNORECASE,
)


def _canonical(label: str, number: str) -> str:
    return f"[{label.upper()}_{int(number)}]"


def _mapping_keys(mapping: Mapping) -> dict[str, str]:
    result = {}
    for key in mapping:
        match = _PLACEHOLDER_RE.fullmatch(key)
        if match:
            result[_canonical(match.group("label"), match.group("number"))] = key
    return result


def deanonymize(text: str, mapping: Mapping, *, strict: bool = False) -> str:
    """Restore known placeholders, including case, spacing and bracket damage.

    A model-added word prefix inside brackets is accepted, for example
    ``[Mr PERSON_1]``. Unknown type/number pairs remain untouched. Replacement
    is a single pass, so placeholder-like text inside an original value is not
    expanded again.
    """
    if not mapping:
        return text

    keys = _mapping_keys(mapping)

    def repl(match: re.Match[str]) -> str:
        canonical = _canonical(match.group("label"), match.group("number"))
        key = keys.get(canonical)
        return match.group(0) if key is None else mapping[key]

    result = _TOLERANT_RE.sub(repl, text)
    if strict:
        leftover = find_unknown_placeholders(result, mapping)
        if leftover:
            raise KeyError(f"Unresolved placeholders: {sorted(set(leftover))}")
    return result


def find_unknown_placeholders(text: str, mapping: Mapping) -> list[str]:
    """Return exact or altered placeholder tokens missing from the mapping."""
    keys = _mapping_keys(mapping)
    unknown = []
    for match in _TOLERANT_RE.finditer(text):
        canonical = _canonical(match.group("label"), match.group("number"))
        if canonical not in keys:
            unknown.append(match.group(0))
    return unknown

"""Russian PII detection through the optional redmadrobot pii-guard pipeline."""

from __future__ import annotations

from collections.abc import Callable
from difflib import SequenceMatcher

from .spans import Span


_DEFAULT_LABEL_MAP: dict[str, str] = {
    "FIRST_NAME": "PERSON",
    "LAST_NAME": "PERSON",
    "MIDDLE_NAME": "PERSON",
    "PERSON": "PERSON",
    "COUNTRY": "LOCATION",
    "REGION": "LOCATION",
    "DISTRICT": "LOCATION",
    "CITY": "LOCATION",
    "STREET": "LOCATION",
    "HOUSE": "LOCATION",
    "LOCATION": "LOCATION",
    "PHONE_NUMBER": "PHONE",
    "EMAIL_ADDRESS": "EMAIL",
    "IP_ADDRESS": "IP",
    "IP_PORT": "IP",
    "DATE_TIME": "DATE",
}


def _original_span(text: str, normalized: str, start: int, end: int) -> tuple[int, int] | None:
    if text == normalized:
        return start, end
    original_positions = []
    for operation, i1, i2, j1, j2 in SequenceMatcher(None, text, normalized, autojunk=False).get_opcodes():
        if j2 <= start or j1 >= end:
            continue
        if operation == "insert":
            continue
        if operation == "equal":
            overlap_start = max(start, j1)
            overlap_end = min(end, j2)
            original_positions.extend((i1 + overlap_start - j1, i1 + overlap_end - j1))
        else:
            original_positions.extend((i1, i2))
    if not original_positions:
        return None
    return min(original_positions), max(original_positions)


class PiiGuardDetector:
    def __init__(
        self,
        *,
        anonymizer_factory: Callable[[], object] | None = None,
        label_map: dict[str, str] | None = None,
    ) -> None:
        self._anonymizer_factory = anonymizer_factory
        self._anonymizer = None
        self._label_map = dict(_DEFAULT_LABEL_MAP) if label_map is None else label_map

    def _get_anonymizer(self):
        if self._anonymizer is None:
            if self._anonymizer_factory is None:
                try:
                    from pii_guard import Anonymizer
                except ImportError as exc:
                    raise RuntimeError(
                        'The pii-guard backend requires pii-guard[ner]; install it '
                        "before selecting ner_backend='pii-guard'."
                    ) from exc
                self._anonymizer = Anonymizer()
            else:
                self._anonymizer = self._anonymizer_factory()
        return self._anonymizer

    def find(self, text: str) -> list[Span]:
        if not text.strip():
            return []
        result = self._get_anonymizer().anonymize(text, mode="tag")
        normalized_text = result.normalized_texts[0]
        spans = []
        for entity in result.entities[0]:
            entity_type = entity["entity_type"] if isinstance(entity, dict) else entity.entity_type
            entity_start = entity["start"] if isinstance(entity, dict) else entity.start
            entity_end = entity["end"] if isinstance(entity, dict) else entity.end
            label = self._label_map.get(entity_type, entity_type)
            original_span = _original_span(text, normalized_text, entity_start, entity_end)
            if original_span is None:
                continue
            start, end = original_span
            spans.append(Span(start, end, label, text[start:end], source="pii_guard"))
        return spans

    def warmup(self) -> None:
        self._get_anonymizer()

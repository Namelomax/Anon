from __future__ import annotations

from types import SimpleNamespace

from anonymizer.pii_guard_ner import PiiGuardDetector


class FakePiiGuard:
    def anonymize(self, text: str, *, mode: str):
        assert mode == "tag"
        entity = SimpleNamespace(start=0, end=11, entity_type="PERSON")
        return SimpleNamespace(
            normalized_texts=[text],
            entities=[[entity]],
        )


def test_pii_guard_spans_use_normalized_text_offsets():
    text = "Иван Петров, тел. +7 999 123-45-67"
    spans = PiiGuardDetector(anonymizer_factory=FakePiiGuard).find(text)
    assert len(spans) == 1
    assert spans[0].text == "Иван Петров"
    assert spans[0].label == "PERSON"
    assert spans[0].source == "pii_guard"


def test_pii_guard_fine_grained_labels_collapse_to_anonymizer_labels():
    class FineGrained(FakePiiGuard):
        def anonymize(self, text: str, *, mode: str):
            entities = [
                SimpleNamespace(start=0, end=6, entity_type="LAST_NAME"),
                SimpleNamespace(start=7, end=13, entity_type="CITY"),
                SimpleNamespace(start=15, end=18, entity_type="INN"),
            ]
            return SimpleNamespace(normalized_texts=[text], entities=[entities])

    spans = PiiGuardDetector(anonymizer_factory=FineGrained).find("Иванов Москва, ИНН")
    assert [span.label for span in spans] == ["PERSON", "LOCATION", "INN"]


def test_pii_guard_normalized_offsets_map_back_to_original_text():
    class Normalizing(FakePiiGuard):
        def anonymize(self, text: str, *, mode: str):
            normalized = "Иван Петров"
            entity = SimpleNamespace(start=0, end=len(normalized), entity_type="PERSON")
            return SimpleNamespace(normalized_texts=[normalized], entities=[[entity]])

    text = "Иван  Петров"
    spans = PiiGuardDetector(anonymizer_factory=Normalizing).find(text)
    assert len(spans) == 1
    assert (spans[0].start, spans[0].end, spans[0].text) == (0, len(text), text)


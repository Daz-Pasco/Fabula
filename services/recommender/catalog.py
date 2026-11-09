import hashlib
import json
from dataclasses import dataclass
from pathlib import Path

CATALOG = Path("data/catalog-editions.json")
WORK_MAP = "canonical-work-map.json"


@dataclass(frozen=True)
class Catalog:
    documents: dict[str, list[str]]
    version: str


def read_catalog(path: Path = CATALOG) -> Catalog:
    editions = path.read_bytes()
    work_map = path.with_name(WORK_MAP).read_bytes()
    works = json.loads(work_map)
    documents: dict[str, list[str]] = {}
    for edition in json.loads(editions):
        work = works.get(edition["id"], f"book-{edition['id']}")
        genres = sorted({label.strip().lower() for label in edition["genres"]})
        documents.setdefault(work, []).extend(
            [
                edition["title"],
                *edition["authors"],
                *genres,
                *edition["subjects"],
            ]
        )
    return Catalog(documents, hashlib.sha256(editions + work_map).hexdigest())

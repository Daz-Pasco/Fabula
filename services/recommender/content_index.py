import hashlib
import json
import platform
from dataclasses import dataclass
from importlib.metadata import version
from pathlib import Path

import joblib
import numpy as np
from scipy.sparse import csr_array
from sklearn import config_context
from sklearn.feature_extraction.text import TfidfVectorizer

from catalog import Catalog
from features import thematic_terms

HERE = Path(__file__).parent
SOURCES = ("catalog.py", "content_index.py", "features.py", "methods/tfidf.py")
LIBRARIES = ("joblib", "numpy", "scikit-learn", "scipy")


@dataclass(frozen=True)
class ContentIndex:
    ids: list[str]
    vectorizer: TfidfVectorizer
    matrix: csr_array
    version: str
    catalog_version: str


def index_version(catalog: Catalog) -> str:
    digest = hashlib.sha256(catalog.version.encode())
    for name in SOURCES:
        digest.update((HERE / name).read_bytes())
    runtime = {name: version(name) for name in LIBRARIES}
    runtime["python"] = platform.python_version()
    digest.update(json.dumps(runtime, sort_keys=True).encode())
    return digest.hexdigest()


def build_index(catalog: Catalog) -> ContentIndex:
    ids = sorted(catalog.documents)
    vectorizer = TfidfVectorizer(analyzer=thematic_terms, sublinear_tf=True)
    with config_context(sparse_interface="sparray"):
        matrix = vectorizer.fit_transform(catalog.documents[work] for work in ids)
    return ContentIndex(
        ids, vectorizer, matrix, index_version(catalog), catalog.version
    )


def write_index(index: ContentIndex, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(index, path)


def read_index(path: Path, catalog: Catalog) -> ContentIndex:
    index = joblib.load(path)
    if index.version != index_version(catalog):
        raise RuntimeError("The index was built from another catalog or version")
    if (
        index.catalog_version != catalog.version
        or index.ids != sorted(catalog.documents)
        or index.matrix.shape != (len(index.ids), len(index.vectorizer.vocabulary_))
        or not np.isfinite(index.matrix.data).all()
    ):
        raise RuntimeError("The index does not describe its catalog")
    return index

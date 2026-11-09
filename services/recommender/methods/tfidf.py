from collections.abc import Iterable, Sequence

from scipy.sparse import csr_array
from sklearn import config_context
from sklearn.preprocessing import normalize

from content_index import ContentIndex
from methods.base import MethodName, Reader, Reason, Scores

FAVORITES_SHARE = 0.75
BLOCK = 512


def content_profile(matrix, rows: Iterable[int]):
    rows = sorted(set(rows))
    if not rows:
        return None
    total = csr_array(matrix[rows].sum(axis=0).reshape(1, -1))
    return normalize(total) if total.nnz else None


def content_scores(matrix, profile, candidates: Iterable[int]) -> dict[int, float]:
    if profile is None:
        return {}
    rows = list(candidates)
    scores = {}
    for start in range(0, len(rows), BLOCK):
        block = rows[start : start + BLOCK]
        matches = (matrix[block] @ profile.T).tocoo()
        scores.update(
            (block[row], float(score))
            for row, score in zip(matches.row, matches.data, strict=True)
            if score > 0
        )
    return scores


class Tfidf:
    name: MethodName = "tfidf"

    def __init__(self, index: ContentIndex):
        self._index = index
        self.version = index.version

    def score(self, reader: Reader, candidates: Sequence[int]) -> Scores:
        matrix = self._index.matrix
        favorites = content_profile(matrix, reader.favorites)
        genres = self._genre_profile(reader.genres)
        covered = len(candidates)
        if favorites is None and genres is None:
            return Scores(covered, has_signal=False)

        has_both = favorites is not None and genres is not None
        favorites_share = FAVORITES_SHARE if has_both else 1
        genres_share = 1 - FAVORITES_SHARE if has_both else 1
        by_favorites = content_scores(matrix, favorites, candidates)
        by_genres = content_scores(matrix, genres, candidates)
        values: dict[int, float] = {}
        reasons: dict[int, list[Reason]] = {}
        for row in by_favorites.keys() | by_genres.keys():
            values[row] = favorites_share * by_favorites.get(
                row, 0
            ) + genres_share * by_genres.get(row, 0)
            reasons[row] = [
                *(["genres"] if row in by_genres else []),
                *(["favorites"] if row in by_favorites else []),
            ]
        return Scores(covered, has_signal=True, values=values, reasons=reasons)

    def _genre_profile(self, genres: Iterable[str]):
        labels = sorted({" ".join(label.lower().split()) for label in genres} - {""})
        if not labels:
            return None
        with config_context(sparse_interface="sparray"):
            matrix = self._index.vectorizer.transform(labels)
        return content_profile(matrix, range(len(labels)))

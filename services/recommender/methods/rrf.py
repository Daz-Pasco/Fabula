from collections.abc import Sequence
from math import isfinite

from methods.als import Als
from methods.base import MethodName, Reader, Scores, best_first
from methods.tfidf import Tfidf

RANK_OFFSET = 60


def _positions(scores):
    return {key: rank for rank, key in enumerate(best_first(scores), 1)}


def weighted_rrf(content, collaborative, *, weight):
    if not 0 <= weight <= 1:
        raise ValueError("The content weight must be between zero and one")
    usable = {k: v for k, v in content.items() if v > 0 and isfinite(v)}
    finite = {k: v for k, v in collaborative.items() if isfinite(v)}
    fused = {}
    for positions, share in (
        (_positions(usable), weight),
        (_positions(finite), 1 - weight),
    ):
        if share:
            for key, rank in positions.items():
                fused[key] = fused.get(key, 0.0) + share / (RANK_OFFSET + rank)
    return fused


class Rrf:
    name: MethodName = "rrf"

    def __init__(self, content: Tfidf, collaborative: Als, weight: float):
        self._content = content
        self._collaborative = collaborative
        self._weight = weight
        self.version = f"{content.version}/{collaborative.version}/{weight}"

    def score(self, reader: Reader, candidates: Sequence[int]) -> Scores:
        content = self._content.score(reader, candidates)
        collaborative = self._collaborative.score(reader, candidates)
        values = weighted_rrf(content.values, collaborative.values, weight=self._weight)
        return Scores(
            covered=content.covered,
            has_signal=content.has_signal or collaborative.has_signal,
            values=values,
            reasons={
                work: [
                    *content.reasons.get(work, []),
                    *collaborative.reasons.get(work, []),
                ]
                for work in values
            },
        )

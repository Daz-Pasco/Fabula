from collections.abc import Sequence

from methods.base import MethodName, Reader, Scores


def most_popular(counts, candidates):
    return {work: float(counts[work]) for work in candidates}


class MostPopular:
    name: MethodName = "most_popular"

    def __init__(self, counts, digest: str):
        self._counts = counts
        self.version = digest

    def score(self, reader: Reader, candidates: Sequence[int]) -> Scores:
        values = most_popular(self._counts, candidates)
        return Scores(
            covered=len(candidates),
            has_signal=True,
            values=values,
            reasons={work: ["popularity"] for work in values},
        )

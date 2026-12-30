import hashlib
from collections.abc import Iterable
from pathlib import Path

from collaborative import read_artifact
from content_index import ContentIndex
from methods.als import Als
from methods.base import RankingMethod, Reader, Scores, best_first
from methods.most_popular import MostPopular
from methods.rrf import Rrf
from methods.tfidf import Tfidf
from protocol import (
    Coverage,
    Health,
    RankedWork,
    RankRequest,
    RankResponse,
    RankStatus,
)
from settings import Settings

HERE = Path(__file__).parent
SOURCES = (HERE / "serving.py", *sorted((HERE / "methods").glob("*.py")))


def configured_method(settings: Settings, index: ContentIndex) -> RankingMethod:
    if settings.method == "tfidf":
        return Tfidf(index)
    artifact = read_artifact(
        settings.collaborative_path,
        settings.collaborative_sha256,
        index.catalog_version,
        index.ids,
        purpose="fabula-consented",
    )
    match settings.method:
        case "als":
            return Als(artifact.model, artifact.digest)
        case "rrf":
            return Rrf(
                Tfidf(index),
                Als(artifact.model, artifact.digest),
                settings.content_weight,
            )
        case "most_popular":
            return MostPopular(artifact.model.counts, artifact.digest)


def model_version(method: RankingMethod) -> str:
    digest = hashlib.sha256(method.version.encode())
    for path in SOURCES:
        digest.update(path.read_bytes())
    return digest.hexdigest()


class Recommender:
    def __init__(self, index: ContentIndex, method: RankingMethod):
        self._index = index
        self._method = method
        self._rows = {work: row for row, work in enumerate(index.ids)}
        self.identity = Health(
            catalogVersion=index.catalog_version,
            method=method.name,
            modelVersion=model_version(method),
        )

    def rank(self, request: RankRequest) -> RankResponse:
        eligible = set(request.candidateIds).difference(
            request.favoriteIds, request.positiveRatingIds
        )
        candidates = sorted(self._known(eligible))
        if len(candidates) < len(eligible):
            return RankResponse(
                **self.identity.model_dump(),
                status="unindexed_candidates",
                coverage=Coverage(candidates=len(eligible), covered=len(candidates)),
                items=[],
            )
        favorites = self._known(request.favoriteIds)
        reader = Reader(
            favorites=favorites,
            liked=favorites | self._known(request.positiveRatingIds),
            genres=tuple(request.genres),
        )
        scores = self._method.score(reader, candidates)
        best = best_first(scores.values)[: request.limit]
        return RankResponse(
            **self.identity.model_dump(),
            status=_status(scores),
            coverage=Coverage(candidates=len(eligible), covered=scores.covered),
            items=[
                RankedWork(
                    id=self._index.ids[row],
                    score=scores.values[row],
                    reasons=scores.reasons[row],
                )
                for row in best
            ],
        )

    def _known(self, works: Iterable[str]) -> frozenset[int]:
        return frozenset(self._rows[work] for work in works if work in self._rows)


def _status(scores: Scores) -> RankStatus:
    if scores.values:
        return "ranked"
    if not scores.covered:
        return "unindexed_candidates"
    return "no_matches" if scores.has_signal else "no_signal"

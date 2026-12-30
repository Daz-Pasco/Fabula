from collections.abc import Sequence
from dataclasses import dataclass, field
from typing import Literal, Protocol

type MethodName = Literal["tfidf", "als", "rrf", "most_popular"]
type Reason = Literal["genres", "favorites", "collaborative", "popularity"]


@dataclass(frozen=True)
class Reader:
    favorites: frozenset[int]
    liked: frozenset[int]
    genres: tuple[str, ...]


@dataclass(frozen=True)
class Scores:
    covered: int
    has_signal: bool
    values: dict[int, float] = field(default_factory=dict)
    reasons: dict[int, list[Reason]] = field(default_factory=dict)


class RankingMethod(Protocol):
    name: MethodName
    version: str

    def score(self, reader: Reader, candidates: Sequence[int]) -> Scores: ...


def best_first[Key: (int, str)](scores: dict[Key, float]) -> list[Key]:
    return sorted(scores, key=lambda key: (-scores[key], key))

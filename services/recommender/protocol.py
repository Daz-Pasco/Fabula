from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field

from methods.base import MethodName, Reason

type WorkId = Annotated[str, Field(min_length=1, max_length=200)]
type Genre = Annotated[str, Field(max_length=80)]
type Sha256 = Annotated[str, Field(pattern=r"^[0-9a-f]{64}$")]
type RankStatus = Literal["ranked", "no_signal", "no_matches", "unindexed_candidates"]

MAX_ITEMS = 40


class RankRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    catalogVersion: Sha256
    candidateIds: list[WorkId] = Field(min_length=1, max_length=10_000)
    favoriteIds: list[WorkId] = Field(max_length=100)
    positiveRatingIds: list[WorkId] = Field(max_length=10_000)
    genres: list[Genre] = Field(max_length=64)
    limit: int = Field(ge=1, le=MAX_ITEMS)


class RankedWork(BaseModel):
    id: WorkId
    score: float = Field(allow_inf_nan=False)
    reasons: list[Reason] = Field(min_length=1)


class Coverage(BaseModel):
    candidates: int = Field(ge=0)
    covered: int = Field(ge=0)


class RankResponse(BaseModel):
    catalogVersion: Sha256
    method: MethodName
    modelVersion: Sha256
    status: RankStatus
    coverage: Coverage
    items: list[RankedWork] = Field(max_length=MAX_ITEMS)


class Health(BaseModel):
    catalogVersion: Sha256
    method: MethodName
    modelVersion: Sha256

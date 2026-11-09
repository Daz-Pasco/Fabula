from collections.abc import Iterable, Sequence
from dataclasses import dataclass, field

import numpy as np
from implicit.cpu.als import AlternatingLeastSquares
from scipy.sparse import csr_matrix
from threadpoolctl import threadpool_limits

from methods.base import MethodName, Reader, Scores


@dataclass(frozen=True)
class ALSFactors:
    item_factors: np.ndarray
    counts: np.ndarray
    regularization: float
    beta: float
    covered: np.ndarray = field(init=False, repr=False)
    gram: np.ndarray = field(init=False, repr=False)

    def __post_init__(self):
        factors = self.item_factors
        covered = self.counts > 0
        gram = factors.T @ factors + self.regularization * np.eye(factors.shape[1])
        for array in (factors, self.counts, gram, covered):
            array.setflags(write=False)
        object.__setattr__(self, "covered", covered)
        object.__setattr__(self, "gram", gram)


def train_als(
    matrix,
    *,
    factors=32,
    regularization=0.1,
    beta=10.0,
    seed=42,
    iterations=20,
    num_threads=1,
):
    if (
        factors < 1
        or iterations < 1
        or num_threads < 1
        or regularization <= 0
        or beta < 0
        or not np.isfinite([regularization, beta]).all()
    ):
        raise ValueError("Invalid ALS hyperparameters")
    positives = csr_matrix(matrix, dtype=np.float32, copy=True)
    positives.eliminate_zeros()
    if not np.all(positives.data == 1):
        raise ValueError("Expected binary positive interactions")
    positives.sum_duplicates()
    counts = np.bincount(positives.indices, minlength=positives.shape[1])
    positives.data.fill(1 + beta)
    with threadpool_limits(limits=1, user_api="blas"):
        als = AlternatingLeastSquares(
            factors=factors,
            regularization=regularization,
            alpha=1,
            iterations=iterations,
            num_threads=num_threads,
            random_state=seed,
        )
        als.fit(positives, show_progress=False)
    items = np.asarray(als.item_factors, dtype=np.float64)
    items[counts == 0] = 0
    return ALSFactors(items, counts, regularization, beta)


def _covered(model: ALSFactors, works: Iterable[int]) -> list[int]:
    return sorted({work for work in works if model.covered[work]})


def fold_in(model: ALSFactors, liked: Iterable[int]):
    works = _covered(model, liked)
    if not works:
        return None
    observed = model.item_factors[works]
    return np.linalg.solve(
        model.gram + model.beta * (observed.T @ observed),
        (1 + model.beta) * observed.sum(axis=0),
    )


def als_scores(model: ALSFactors, profile, candidates: Iterable[int]):
    if profile is None:
        return {}
    works = _covered(model, candidates)
    values = model.item_factors[works] @ profile
    return dict(zip(works, map(float, values), strict=True))


class Als:
    name: MethodName = "als"

    def __init__(self, model: ALSFactors, digest: str):
        self._model = model
        self.version = digest

    def score(self, reader: Reader, candidates: Sequence[int]) -> Scores:
        profile = fold_in(self._model, reader.liked)
        values = als_scores(self._model, profile, candidates)
        return Scores(
            covered=int(self._model.covered[candidates].sum()),
            has_signal=profile is not None,
            values=values,
            reasons={work: ["collaborative"] for work in values},
        )

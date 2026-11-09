import csv
import hashlib
import io
from collections import Counter, defaultdict
from dataclasses import dataclass
from pathlib import Path
from statistics import median

import numpy as np
from scipy.sparse import csr_matrix


@dataclass(frozen=True)
class Feedback:
    positives: csr_matrix
    records: Counter[str]


def read_feedback(path: Path, expected_digest: str, ids: list[str]) -> Feedback:
    records: Counter[str] = Counter()
    ratings = _read_ratings(path, expected_digest, ids, records)
    positives = []
    for pair, values in sorted(ratings.items()):
        records["conflictingPairs"] += len(values) > 1
        if median(values) >= 4:
            positives.append(pair)
        else:
            records["nonPositivePairs"] += 1
    if not positives:
        raise ValueError("No compatible positive feedback")
    users = {key: i for i, key in enumerate(sorted({key for key, _ in positives}))}
    matrix = csr_matrix(
        (
            np.ones(len(positives)),
            ([users[key] for key, _ in positives], [col for _, col in positives]),
        ),
        shape=(len(users), len(ids)),
    )
    records.update(positivePairs=len(positives), positiveReaders=len(users))
    return Feedback(matrix, records)


def _read_ratings(
    path: Path, expected_digest: str, ids: list[str], records: Counter[str]
) -> dict[tuple[str, int], set[int]]:
    columns = {key: i for i, key in enumerate(ids)}
    ratings = defaultdict(set)
    with path.open("rb") as raw:
        if hashlib.file_digest(raw, "sha256").hexdigest() != expected_digest:
            raise ValueError("Interactions digest mismatch")
        raw.seek(0)
        reader = csv.DictReader(io.TextIOWrapper(raw, encoding="utf-8-sig", newline=""))
        if reader.fieldnames != ["reader", "work_id", "rating"]:
            raise ValueError("Expected CSV header reader,work_id,rating")
        for record in reader:
            records["rows"] += 1
            if (
                None in record
                or not (record["reader"] or "").strip()
                or record["rating"] not in {"0", "1", "2", "3", "4", "5"}
            ):
                records["invalid"] += 1
                continue
            if record["work_id"] not in columns:
                records["unknownWork"] += 1
                continue
            rating = int(record["rating"])
            if not rating:
                records["unrated"] += 1
                continue
            pair = (record["reader"], columns[record["work_id"]])
            if rating in ratings[pair]:
                records["duplicate"] += 1
            ratings[pair].add(rating)
    return ratings

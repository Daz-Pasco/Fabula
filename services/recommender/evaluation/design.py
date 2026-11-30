from collections import Counter

import numpy as np
from scipy.sparse import csr_matrix

from common import CFG, PRIVATE, read, rng, write


def partition(values, user, label):
    values = sorted(values)
    rng(f"warm/{user}/{label}").shuffle(values)
    n = len(values)
    train = (8 * n) // 10
    valid = max(int(label == "positive"), n // 10)
    return values[:train], values[train:train + valid], values[train + valid:]


def make_split(observations, ids):
    index = {work: idx for idx, work in enumerate(ids)}
    observations = {u: {index[w]: r for w, r in obs.items()} for u, obs in observations.items()}
    active = sorted(u for u, obs in observations.items()
                    if sum(r >= 4 for r in obs.values()) >= CFG["minimum_warm_positives"])
    rng("cold-users").shuffle(active)
    n_hold = len(active) // 5
    cold_val = set(active[:n_hold // 2])
    cold_test = set(active[n_hold // 2:n_hold])
    warm = set(active[n_hold:])
    design = {}
    counts = Counter()
    for user in sorted(observations):
        obs = observations[user]
        pos = sorted(i for i, rating in obs.items() if rating >= 4)
        other = sorted(obs.keys() - set(pos))
        if user in warm:
            positive = partition(pos, user, "positive")
            rest = partition(other, user, "other")
            row = {"group": "warm"}
            blocks = []
            for name, p, q in zip(("train", "valid", "test"), positive, rest, strict=True):
                row[name] = {"positive": sorted(p), "other": sorted(q)}
                b = set(p + q)
                assert not any(b & prev for prev in blocks)
                blocks.append(b)
                counts[f"{name}_positive"] += len(p)
                counts[f"{name}_other"] += len(q)
            assert set.union(*blocks) == set(obs)
        else:
            group = "cold_validation" if user in cold_val else "cold_test" if user in cold_test else "sparse"
            rng(f"cold-target/{user}").shuffle(pos)
            target = (len(pos) + 4) // 5
            row = {"group": group, "target": pos[:target], "pool": pos[target:]}
            assert set(row["pool"]).isdisjoint(row["target"])
            assert set(row["pool"] + row["target"]) == {i for i in obs if obs[i] >= 4}
        counts[row["group"] + "_users"] += 1
        design[user] = row
    held = sorted(rng("cold-works").sample(range(len(ids)), len(ids) // 10))
    return {"users": design, "new_works": held}, dict(counts)


def support(row, phase, blocked=()):
    names = ("train",) if phase == "valid" else ("train", "valid")
    positive = set()
    seen = set()
    for name in names:
        positive.update(row[name]["positive"])
        seen.update(row[name]["other"])
    seen.update(positive)
    return sorted(positive.difference(blocked)), seen.difference(blocked)


def training(design, size, phase, blocked=()):
    rows, cols = [], []
    warm = [row for row in design["users"].values() if row["group"] == "warm"]
    for user_index, row in enumerate(warm):
        pos, _ = support(row, phase, blocked)
        rows.extend([user_index] * len(pos))
        cols.extend(pos)
    matrix = csr_matrix((np.ones(len(cols), dtype=np.float32), (rows, cols)), shape=(len(warm), size))
    assert matrix.nnz == len(cols)
    if blocked:
        assert matrix[:, sorted(blocked)].nnz == 0
    return matrix


def main():
    ids = sorted(read(PRIVATE / "catalog.json"))
    design, counts = make_split(read(PRIVATE / "interactions.json"), ids)
    write(PRIVATE / "split.json", design)
    write(PRIVATE / "split_counts.json", counts)
    print(counts)


if __name__ == "__main__":
    main()

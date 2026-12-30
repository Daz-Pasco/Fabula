import json
from collections import Counter, defaultdict
from itertools import combinations

import numpy as np

from common import CFG, PRIVATE, REPORT, environment, read, sha, write, write_csv

MEASURES = ("precision", "recall", "ndcg", "diversity", "novelty")
METHODS = ("RRF", "ALS", "TF-IDF", "MostPopular", "TF-IDF-no-description")


def mean(values):
    values = [v for v in values if v is not None]
    return float(np.mean(values)) if values else None


def aggregate(rows, union):
    size = len(rows)
    length = [r["length"] for r in rows]
    distinct = {i for r in rows for i in r["ranked"]}
    return {
        "users": size, "users_with_target": sum(bool(r["targets"]) for r in rows),
        "users_without_target": sum(not r["targets"] for r in rows),
        "mean_targets": mean(r["targets"] for r in rows), "mean_support": mean(r["support"] for r in rows),
        "candidate_union": union, "min_eligible": min(r["eligible"] for r in rows),
        "max_eligible": max(r["eligible"] for r in rows),
        **{v: mean(r[v] for r in rows) for v in MEASURES},
        "diversity_defined_fraction": mean(r["diversity"] is not None for r in rows),
        "novelty_defined_fraction": mean(r["novelty"] is not None for r in rows),
        "catalog_coverage": len(distinct) / union, "distinct_recommended": len(distinct),
        "service_coverage": mean(n > 0 for n in length),
        "length_min": min(length), "length_median": float(np.median(length)),
        "length_mean": mean(length), "length_max": max(length),
        "length_histogram": json.dumps(dict(sorted(Counter(length).items()))),
        "full_length_fraction": mean(n == rows[0]["k"] for n in length),
        "item_representation": mean(r["represented"] / r["eligible"] for r in rows),
        "score_coverage": mean(r["scored"] / r["eligible"] for r in rows),
        "new_fraction_of_returned": (sum(r["new_slots"] for r in rows) / sum(length)
                                     if sum(length) and rows[0]["scenario"] == "new_works" else None),
    }


def bootstrap(rows):
    values = defaultdict(lambda: defaultdict(list))
    for row in rows:
        key = (row["scenario"], row["level"], row["k"], row["method"])
        values[key][row["user"]].append([np.nan if row[v] is None else row[v] for v in MEASURES])
    cells = defaultdict(dict)
    for (group, level, k, method), users in values.items():
        cell = cells[(group, level, k)]
        user_ids = sorted(users)
        avg = np.stack([np.mean(users[u], axis=0) for u in user_ids])
        cell[method] = user_ids, avg
    records = []
    for (group, level, k), methods in sorted(cells.items()):
        for a, b in combinations([m for m in METHODS if m in methods], 2):
            ua, va = methods[a]
            ub, vb = methods[b]
            if ua != ub:
                raise ValueError("Unpaired users")
            for idx, metric in enumerate(MEASURES):
                delta = (va - vb)[:, idx]
                delta = delta[np.isfinite(delta)]
                n = len(delta)
                low, high, estimate = None, None, None
                if n:
                    gen = np.random.default_rng(CFG["split_seed"])
                    draws = gen.integers(n, size=(CFG["bootstrap_resamples"], n))
                    low, high = map(float, np.quantile(delta[draws].mean(axis=1), [.025, .975]))
                    estimate = float(delta.mean())
                records.append({"scenario": group, "level": level, "k": k, "first": a,
                                "second": b, "metric": metric, "paired_users": n,
                                "mean_difference": estimate, "lower_95": low, "upper_95": high})
    return records


def seed_summary(by_seed):
    grouped = defaultdict(list)
    for row in by_seed:
        if row["scenario"] == "warm":
            grouped[(row["method"], row["k"])].append(row)
    result = []
    for (method, k), obs in sorted(grouped.items()):
        for metric in (*MEASURES, "catalog_coverage", "service_coverage", "score_coverage"):
            vals = [r[metric] for r in obs if r[metric] is not None]
            result.append({"method": method, "k": k, "metric": metric, "seeds": len(vals),
                           "mean": mean(vals), "sd_sample": float(np.std(vals, ddof=1)) if len(vals) > 1 else None,
                           "min": min(vals, default=None), "max": max(vals, default=None)})
    return result


def main():
    checked = {}
    for name in ("frozen.json", "selection.json", "per_user.json", "candidate_unions.json"):
        a, b = [sha(PRIVATE / rep / name) for rep in ("A", "B")]
        if a != b:
            raise ValueError(f"Replicates differ: {name}")
        checked[name] = a
    folder = PRIVATE / "A"
    for name, digest in read(folder / "frozen.json")["inputs"].items():
        if sha(PRIVATE / name) != digest:
            raise RuntimeError(f"Current private inputs differ: {name}")
    rows = read(folder / "per_user.json")
    unions = {(r["scenario"], r["level"]): r["union"] for r in read(folder / "candidate_unions.json")}
    groups = defaultdict(list)
    for row in rows:
        key = tuple(row[k] for k in ("scenario", "level", "method", "k", "seed"))
        groups[key].append(row)
    result = []
    for (scenario, level, method, k, seed), observations in sorted(groups.items()):
        assert len({r["user"] for r in observations}) == len(observations)
        result.append({"scenario": scenario, "level": level, "method": method, "k": k, "seed": seed,
                       **aggregate(observations, unions[(scenario, level)])})
    source = read(PRIVATE / "population.json")
    run_costs = []
    for replicate in ("A", "B"):
        for stage in ("prepare", "tune", "evaluate"):
            for cost in read(PRIVATE / replicate / (stage + "_costs.json")):
                run_costs.append({"replicate": replicate, **cost})
    write_csv(REPORT / "metrics.csv", result)
    write_csv(REPORT / "bootstrap.csv", bootstrap(rows))
    write_csv(REPORT / "seed_dispersion.csv", seed_summary(result))
    write_csv(REPORT / "costs.csv", run_costs)
    write(REPORT / "selection.json", read(folder / "selection.json"))
    public_files = ("metrics.csv", "bootstrap.csv", "seed_dispersion.csv", "selection.json", "costs.csv")
    write(REPORT / "manifest.json", {
        "source_project": "https://sites.google.com/eng.ucsd.edu/ucsdbookgraph",
        "conditions": "Academic use only; no redistribution or commercial use.",
        "sources": source["sources"], "population": source["population"],
        "split_counts": read(PRIVATE / "split_counts.json"), "environment": environment(),
        "held_works": len(read(PRIVATE / "split.json")["new_works"]),
        "frozen": read(folder / "frozen.json"), "identical_replicates_sha256": checked,
        "public_outputs_sha256": {name: sha(REPORT / name) for name in public_files}})
    print(f"Verified A/B and released {len(result)} aggregated metric rows.")


if __name__ == "__main__":
    main()

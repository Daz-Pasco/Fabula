import argparse
import os
for variable in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS", "BLIS_NUM_THREADS"):
    os.environ[variable] = "1"

import numpy as np
from threadpoolctl import threadpool_limits

from common import CFG, PRIVATE, read, timed, write
from design import training
from methods.base import best_first
from methods.rrf import weighted_rrf
from ranking import (collaborative, content, content_space, eligible, fit, ndcg,
                     popularity, tune, warm_queries)


def cold_queries(design, size):
    for user, row in sorted(design["users"].items(), key=lambda item: (item[1]["group"] != "cold_validation", item[0])):
        if row["group"] == "warm":
            continue
        pool = row["pool"]
        band = next(name for limit, name in ((0, "0"), (2, "1-2"), (4, "3-4"),
                                            (9, "5-9"), (size, "10+")) if len(pool) <= limit)
        if not row["target"]:
            band = "no_target"
        elif row["group"] != "sparse" and len(pool) < 10:
            band = "under_10"
        levels = CFG["cold_support"] if pool else [0]
        for level in levels:
            pos = pool[:level]
            seen, target = set(pos), set(row["target"])
            assert seen.isdisjoint(target) and pos == pool[:len(pos)]
            yield (row["group"] + "_pool_" + band, level, user, pos, seen, target, eligible(size, seen))


class Measurements:
    def __init__(self, ids):
        self.ids = ids
        self.index = {w: i for i, w in enumerate(ids)}
        self.rows = []
        self.always_excluded = {}

    def record(self, scenario, level, user, pos, seen, target, candidates, methods, seeds,
               matrix, counts, held):
        group = (scenario, level)
        if group not in self.always_excluded:
            self.always_excluded[group] = set(seen)
        else:
            self.always_excluded[group].intersection_update(seen)
        assert len(candidates) == len(self.ids) - len(seen)
        assert target.isdisjoint(seen)
        mass = counts.sum() + len(counts)
        for method, (scores, represented) in methods.items():
            ranked = [self.index[w] for w in best_first(scores)[:max(CFG["cutoffs"])]]
            assert len(set(ranked)) == len(ranked) and seen.isdisjoint(ranked)
            if method == "ALS" and held:
                assert held.isdisjoint(ranked)
            if ranked:
                vectors = matrix[ranked]
                sims = (vectors @ vectors.T).toarray()
                nonzero = np.diff(vectors.indptr) > 0
            for k in CFG["cutoffs"]:
                top = ranked[:k]
                n = len(top)
                hits = len(target.intersection(top))
                diversity = None
                if n >= 2 and nonzero[:n].all():
                    i, j = np.triu_indices(n, k=1)
                    diversity = float(np.mean(1 - sims[i, j]))
                row = {"scenario": scenario, "level": level, "user": user, "support": len(pos),
                       "method": method, "k": k, "eligible": len(candidates), "targets": len(target),
                       "ranked": top, "length": n, "represented": represented, "scored": len(scores),
                       "precision": hits / k if target else None,
                       "recall": hits / len(target) if target else None,
                       "ndcg": ndcg(top, target, k), "diversity": diversity,
                       "novelty": float(np.mean(-np.log2((counts[top] + 1) / mass))) if n else None,
                       "new_slots": len(held.intersection(top))}
                self.rows.extend({**row, "seed": seed} for seed in seeds)

    def save(self, folder):
        write(folder / "per_user.json", self.rows)
        write(folder / "candidate_unions.json",
              [{"scenario": group, "level": level, "union": len(self.ids) - len(exclusion)}
               for (group, level), exclusion in sorted(self.always_excluded.items())])


def evaluate(catalog, ids, design, selection, costs, folder):
    params = selection.copy()
    weight = params.pop("weight")
    metrics = Measurements(ids)
    seeds = CFG["als_seeds"]
    for scenario in ("warm", "new_works"):
        held = set(design["new_works"]) if scenario == "new_works" else set()
        fits = seeds if not held else seeds[:1]
        with timed(costs, scenario + "_tfidf_fit"):
            matrix = content_space(catalog, ids, held=held)
            stripped = None if held else content_space(catalog, ids, descriptions=False)
        train = training(design, len(ids), "test", held)
        counts = np.asarray(train.sum(axis=0)).ravel().astype("int64")
        by_id = dict(zip(ids, counts, strict=True))
        models = {}
        for seed in fits:
            with timed(costs, f"{scenario}_als_fit_{seed}"):
                models[seed] = fit(train, params, seed)
                assert np.array_equal(models[seed].counts, counts)
        cb_mask = np.diff(matrix.indptr) > 0
        cf_mask = counts > 0
        hybrid_mask = ((weight > 0) & cb_mask) | ((weight < 1) & cf_mask)
        stripped_mask = np.diff(stripped.indptr) > 0 if stripped is not None else None

        def measure(group, level, user, pos, seen, target, cand, use_seeds, ablate=False):
            cb = content(matrix, pos, cand, ids)
            represented_cb = int(cb_mask[cand].sum())
            common = {"MostPopular": (popularity(by_id, cand, ids), len(cand)),
                      "TF-IDF": (cb, represented_cb)}
            if ablate:
                common["TF-IDF-no-description"] = (content(stripped, pos, cand, ids),
                                                   int(stripped_mask[cand].sum()))
            args = group, level, user, pos, seen, target, cand
            metrics.record(*args, common, use_seeds, matrix, counts, held)
            represented_cf = int(cf_mask[cand].sum())
            represented_h = int(hybrid_mask[cand].sum())
            for seed in use_seeds:
                cf = collaborative(models[seed], pos, cand, ids)
                hybrid = weighted_rrf(cb, cf, weight=weight)
                metrics.record(*args, {"ALS": (cf, represented_cf), "RRF": (hybrid, represented_h)},
                               [seed], matrix, counts, held)

        with timed(costs, scenario + "_rank_and_measure"):
            for args in warm_queries(design, len(ids), "test", held):
                measure(scenario, -1, *args, fits, ablate=not held)
        if not held:
            with timed(costs, "cold_users_rank_and_measure"):
                for args in cold_queries(design, len(ids)):
                    measure(*args, seeds[:1])
    metrics.save(folder)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("stage", choices=("tune", "evaluate"))
    parser.add_argument("replicate", choices=("A", "B"))
    args = parser.parse_args()
    folder = PRIVATE / args.replicate
    costs = []
    catalog = read(PRIVATE / "catalog.json")
    ids = sorted(catalog)
    design = read(PRIVATE / "split.json")
    with threadpool_limits(limits=1):
        if args.stage == "tune":
            result = tune(catalog, ids, design, costs, timed)
            write(folder / "selection.json", result)
        else:
            evaluate(catalog, ids, design, read(folder / "selection.json")["selected"], costs, folder)
    write(folder / (args.stage + "_costs.json"), costs)


if __name__ == "__main__":
    main()

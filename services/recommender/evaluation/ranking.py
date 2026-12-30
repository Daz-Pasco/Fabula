import math
from itertools import product

import numpy as np
from sklearn import config_context
from sklearn.feature_extraction.text import TfidfVectorizer

from common import CFG
from design import support, training
from features import thematic_terms
from methods.als import als_scores, fold_in, train_als
from methods.base import best_first
from methods.most_popular import most_popular
from methods.rrf import weighted_rrf
from methods.tfidf import content_profile, content_scores


def content_space(catalog, ids, *, descriptions=True, held=frozenset()):
    fields = [catalog[w]["titles"] + catalog[w]["authors"] +
              (catalog[w]["descriptions"] if descriptions else []) for w in ids]
    vectorizer = TfidfVectorizer(analyzer=thematic_terms, sublinear_tf=True,
                                 max_features=CFG["max_features"])
    with config_context(sparse_interface="sparray"):
        if held:
            vectorizer.fit(fields[i] for i in range(len(ids)) if i not in held)
            return vectorizer.transform(fields)
        return vectorizer.fit_transform(fields)


def fit(matrix, params, seed):
    return train_als(matrix, **params, seed=seed, iterations=CFG["iterations"],
                     num_threads=CFG["num_threads"])


def content(matrix, pos, candidates, ids):
    scores = content_scores(matrix, content_profile(matrix, pos), candidates)
    return {ids[i]: v for i, v in scores.items()}


def collaborative(model, pos, candidates, ids):
    scores = als_scores(model, fold_in(model, pos), candidates)
    return {ids[i]: v for i, v in scores.items()}


def popularity(counts, candidates, ids):
    return most_popular(counts, (ids[i] for i in candidates))


def ndcg(ranked, target, k):
    if not target:
        return None
    gain = sum(1 / math.log2(rank + 2) for rank, item in enumerate(ranked[:k]) if item in target)
    return gain / sum(1 / math.log2(rank + 2) for rank in range(min(k, len(target))))


def eligible(size, seen):
    return [i for i in range(size) if i not in seen]


def warm_queries(design, size, phase, held=frozenset()):
    for user, row in design["users"].items():
        if row["group"] != "warm":
            continue
        pos, seen = support(row, phase, held)
        if held:
            target = {i for key in ("train", "valid", "test") for i in row[key]["positive"] if i in held}
        else:
            target = set(row[phase]["positive"])
        assert set(pos) <= seen and seen.isdisjoint(target) and seen.isdisjoint(held)
        yield user, pos, seen, target, eligible(size, seen)


def tune(catalog, ids, design, costs, timed):
    with timed(costs, "validation_content_fit"):
        matrix = content_space(catalog, ids)
    training_matrix = training(design, len(ids), "valid")
    grid = []
    winning, best, best_score = None, None, -1
    for factors, beta, reg in product(CFG["factors"], CFG["beta"], sorted(CFG["regularization"], reverse=True)):
        params = dict(factors=factors, regularization=reg, beta=beta)
        label = f"validation_als_f{factors}_b{beta}_r{reg}"
        with timed(costs, label + "_fit"):
            model = fit(training_matrix, params, CFG["split_seed"])
        with timed(costs, label + "_rank"):
            values = []
            for _, pos, _, target, candidates in warm_queries(design, len(ids), "valid"):
                ranking = best_first(collaborative(model, pos, candidates, ids))
                values.append(ndcg(ranking, {ids[i] for i in target}, 10))
        mean = float(np.mean(values))
        grid.append({**params, "users": len(values), "macro_ndcg10": mean})
        if mean > best_score:
            winning, best, best_score = params, model, mean

    by_weight = {w: [] for w in CFG["weights"]}
    with timed(costs, "validation_rrf_weight_grid"):
        for _, pos, _, target, candidates in warm_queries(design, len(ids), "valid"):
            cb = content(matrix, pos, candidates, ids)
            cf = collaborative(best, pos, candidates, ids)
            relevant = {ids[i] for i in target}
            for w in by_weight:
                ranked = best_first(weighted_rrf(cb, cf, weight=w))
                by_weight[w].append(ndcg(ranked, relevant, 10))
    means = {w: float(np.mean(v)) for w, v in by_weight.items()}
    w = min(means, key=lambda x: (-means[x], abs(x - 0.5), x))
    return {"selected": {**winning, "weight": w}, "als_validation": grid,
            "rrf_validation": [{"weight": k, "users": len(by_weight[k]), "macro_ndcg10": v}
                               for k, v in means.items()]}

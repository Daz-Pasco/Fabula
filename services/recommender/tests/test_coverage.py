import unittest

import numpy as np

from catalog import Catalog
from content_index import build_index
from methods.als import Als, ALSFactors
from methods.most_popular import MostPopular
from methods.rrf import Rrf
from methods.tfidf import Tfidf
from protocol import RankRequest
from serving import Recommender

VERSION = "a" * 64
INDEX = build_index(
    Catalog(
        {
            "a": ["Castle", "horror"],
            "b": ["Ghost", "horror"],
            "c": ["Island", "adventure"],
            "liked": ["Vampire", "horror"],
        },
        VERSION,
    )
)


def model(counts):
    factors = np.array([[1.0, 0.0], [0.5, 0.5], [0.0, 1.0], [1.0, 0.1]])
    counts = np.array(counts)
    factors[counts == 0] = 0
    return ALSFactors(factors, counts, regularization=0.1, beta=10.0)


def methods(counts=(3, 2, 1, 4)):
    tfidf, als = Tfidf(INDEX), Als(model(counts), "als")
    return tfidf, als, Rrf(tfidf, als, 0.25), MostPopular(np.array(counts), "pop")


def ask(method, candidates, **signals):
    request = {
        "catalogVersion": VERSION,
        "candidateIds": candidates,
        "favoriteIds": ["liked"],
        "positiveRatingIds": [],
        "genres": ["horror"],
        "limit": 12,
    } | signals
    return Recommender(INDEX, method).rank(RankRequest(**request))


class GeneralIndex(unittest.TestCase):
    def test_one_missing_candidate_stops_the_whole_ranking(self):
        for method in methods():
            with self.subTest(method.name):
                answer = ask(method, ["a", "b", "c", "recent"])
                self.assertEqual(answer.status, "unindexed_candidates")
                self.assertEqual(answer.items, [])
                self.assertEqual(answer.coverage.candidates, 4)
                self.assertEqual(answer.coverage.covered, 3)


class CollaborativeModel(unittest.TestCase):
    def test_als_ranks_what_it_knows_and_says_how_much(self):
        _, als, *_ = methods((3, 0, 1, 4))
        answer = ask(als, ["a", "b", "c"])
        self.assertEqual(answer.status, "ranked")
        self.assertEqual([item.id for item in answer.items], ["a", "c"])
        self.assertEqual((answer.coverage.candidates, answer.coverage.covered), (3, 2))
        self.assertTrue(all(i.reasons == ["collaborative"] for i in answer.items))

    def test_rrf_keeps_the_book_through_its_content(self):
        *_, rrf, _ = methods((3, 0, 1, 4))
        answer = ask(rrf, ["a", "b", "c"])
        self.assertEqual(answer.status, "ranked")
        self.assertEqual((answer.coverage.candidates, answer.coverage.covered), (3, 3))
        reasons = {item.id: item.reasons for item in answer.items}
        self.assertEqual(reasons["b"], ["genres", "favorites"])
        self.assertIn("collaborative", reasons["a"])

import unittest
import warnings

import numpy as np

from catalog import Catalog
from content_index import build_index
from methods.base import Reader
from methods.tfidf import BLOCK, Tfidf

THEMES = ("horror", "adventure", "science fiction", "poetry", "satire")
CATALOG = Catalog(
    {
        f"work-{i:04}": [f"Title {i % 7} {i % 11}", f"Author {i % 13}", THEMES[i % 5]]
        for i in range(BLOCK + 90)
    },
    "a" * 64,
)
FAVORITES = frozenset({3, 8})
CANDIDATES = [row for row in range(len(CATALOG.documents)) if row not in FAVORITES]


def unit(rows):
    total = rows.sum(axis=0)
    return total / np.linalg.norm(total)


class Content(unittest.TestCase):
    def setUp(self):
        self.enterContext(
            warnings.catch_warnings(action="error", category=DeprecationWarning)
        )
        self.index = build_index(CATALOG)

    def test_scores_and_reasons_follow_both_signals_in_every_block(self):
        dense = self.index.matrix.toarray()
        terms = [self.index.vectorizer.vocabulary_[x] for x in ("horror", "satire")]
        by_favorites = dense @ unit(dense[sorted(FAVORITES)])
        by_genres = dense @ unit(np.eye(dense.shape[1])[terms])
        both = 0.75 * by_favorites + 0.25 * by_genres
        for name, books, genres, expected in (
            ("favorites", FAVORITES, (), by_favorites),
            ("genres", frozenset(), ("Satire", " horror "), by_genres),
            ("both", FAVORITES, ("horror", "satire"), both),
        ):
            with self.subTest(name):
                reader = Reader(books, FAVORITES | {20}, genres)
                scores = Tfidf(self.index).score(reader, CANDIDATES)
                positive = [row for row in CANDIDATES if expected[row] > 0]
                self.assertEqual(sorted(scores.values), positive)
                np.testing.assert_allclose(
                    [scores.values[row] for row in positive], expected[positive]
                )
                for row in positive:
                    reasons = [
                        *(["genres"] if genres and by_genres[row] > 0 else []),
                        *(["favorites"] if books and by_favorites[row] > 0 else []),
                    ]
                    self.assertEqual(scores.reasons[row], reasons)

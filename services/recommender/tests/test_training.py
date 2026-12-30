import hashlib
import json
import tempfile
import unittest
from pathlib import Path

from catalog import WORK_MAP, read_catalog
from collaborative import TrainingParameters, read_artifact
from training import train

PURPOSE = "synthetic-fixture"
EXTRACT = """\
reader,work_id,rating
ann,book-a,5
ann,book-b,5
ann,book-b,2
ann,book-b,5
ben,book-a,1
ben,book-a,4
ben,book-a,5
ben,book-b,3
ben,book-b,5
ben,book-c,2
cat,book-c,0
cat,book-unknown,5
cat,book-c,6
 ,book-c,5
"""


class Training(unittest.TestCase):
    def test_the_median_of_the_distinct_ratings_decides_what_is_liked(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        folder = Path(temporary.name)
        catalog = folder / "catalog.json"
        interactions = folder / "interactions.csv"
        source = folder / "source.json"
        output = folder / "model.npz"
        editions = [
            {"id": key, "title": key, "authors": [], "genres": [], "subjects": []}
            for key in "abcd"
        ]
        catalog.write_text(json.dumps(editions), encoding="utf-8")
        (folder / WORK_MAP).write_text("{}", encoding="utf-8")
        interactions.write_text(EXTRACT, encoding="utf-8")
        known = read_catalog(catalog)
        digest = hashlib.sha256(interactions.read_bytes()).hexdigest()
        description = {
            "purpose": PURPOSE,
            "catalogVersion": known.version,
            "interactionsSha256": digest,
        }
        source.write_text(json.dumps(description), encoding="utf-8")
        parameters = TrainingParameters(factors=2, iterations=2)
        trained = train(catalog, source, interactions, output, parameters)
        artifact = read_artifact(
            output,
            trained.digest,
            known.version,
            sorted(known.documents),
            purpose=PURPOSE,
        )
        self.assertEqual(artifact.model.counts.tolist(), [2, 1, 0, 0])
        self.assertEqual(
            artifact.manifest.records,
            {
                "rows": 14,
                "invalid": 2,
                "unknownWork": 1,
                "unrated": 1,
                "duplicate": 1,
                "conflictingPairs": 3,
                "nonPositivePairs": 2,
                "positivePairs": 3,
                "positiveReaders": 2,
                "coveredWorks": 2,
            },
        )

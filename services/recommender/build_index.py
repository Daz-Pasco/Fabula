import argparse
from pathlib import Path

from catalog import CATALOG, read_catalog
from content_index import build_index, write_index

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--catalog", type=Path, default=CATALOG)
    parser.add_argument("--output", type=Path, default=Path("artifacts/index.joblib"))
    args = parser.parse_args()
    index = build_index(read_catalog(args.catalog))
    write_index(index, args.output)
    print(f"Built {index.version} ({len(index.ids)} works)")

import argparse
import json
from pathlib import Path

from app import app
from catalog import read_catalog


def contract() -> str:
    schema = app.openapi()
    version = {"const": read_catalog().version, "type": "string"}
    models = schema["components"]["schemas"]
    for name in ("RankRequest", "RankResponse", "Health"):
        models[name]["properties"]["catalogVersion"] = version
    return json.dumps(schema, indent=2, sort_keys=True) + "\n"


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("path", type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if not args.check:
        args.path.write_text(contract(), encoding="utf-8", newline="\n")
    elif args.path.read_text(encoding="utf-8") != contract():
        raise SystemExit(f"{args.path} does not match the service")

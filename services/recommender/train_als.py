import argparse
import json
from pathlib import Path

from catalog import CATALOG, read_catalog
from collaborative import TrainingParameters, read_artifact
from training import train

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    build = commands.add_parser("train")
    build.add_argument("--source-manifest", type=Path, required=True)
    build.add_argument("--interactions", type=Path, required=True)
    build.add_argument("--output", type=Path, required=True)
    for name, field in TrainingParameters.model_fields.items():
        build.add_argument(
            "--" + name.replace("_", "-"),
            type=type(field.default),
            default=field.default,
        )
    verify = commands.add_parser("verify")
    verify.add_argument("--artifact", type=Path, required=True)
    verify.add_argument("--sha256", required=True)
    verify.add_argument(
        "--purpose",
        choices=["fabula-consented", "synthetic-fixture"],
        default="fabula-consented",
    )
    for command in (build, verify):
        command.add_argument("--catalog", type=Path, default=CATALOG)
    args = parser.parse_args()
    if args.command == "train":
        params = TrainingParameters(
            **{name: getattr(args, name) for name in TrainingParameters.model_fields}
        )
        artifact = train(
            args.catalog, args.source_manifest, args.interactions, args.output, params
        )
    else:
        known = read_catalog(args.catalog)
        artifact = read_artifact(
            args.artifact,
            args.sha256,
            known.version,
            sorted(known.documents),
            purpose=args.purpose,
        )
    report = {"sha256": artifact.digest, **artifact.manifest.model_dump()}
    print(json.dumps(report, indent=2))

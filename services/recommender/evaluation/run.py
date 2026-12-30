import argparse
import subprocess
import sys

from common import HERE, PRIVATE, read, sha, write


def execute(script, *args):
    subprocess.run([sys.executable, "-B", str(HERE / script), *args], check=True)


def fingerprints():
    service = HERE.parent
    paths = [HERE / "protocol.json", service / "features.py", service / "uv.lock",
             *sorted((service / "methods").glob("*.py")), *sorted(HERE.glob("*.py"))]
    return {path.name: sha(path) for path in paths}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--prepared", action="store_true", help="Reuse already normalized private inputs")
    args = parser.parse_args()
    if not args.prepared:
        execute("prepare.py")
    frozen = fingerprints()
    previous = None
    for replicate in ("A", "B"):
        if replicate == "B":
            execute("prepare.py")
        execute("design.py")
        inputs = {name: sha(PRIVATE / name) for name in ("catalog.json", "interactions.json", "split.json")}
        if previous is not None and inputs != previous:
            raise RuntimeError("Independent split or normalized inputs differ")
        previous = inputs
        folder = PRIVATE / replicate
        write(folder / "prepare_costs.json", read(PRIVATE / "population.json")["costs"])
        write(folder / "frozen.json", {"inputs": inputs, "implementation": frozen})
        execute("score.py", "tune", replicate)
        execute("score.py", "evaluate", replicate)
        if frozen != fingerprints():
            raise RuntimeError("Implementation changed during the experiment")
    execute("summarize.py")


if __name__ == "__main__":
    main()

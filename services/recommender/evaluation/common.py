import csv
import hashlib
import json
import os
import platform
import random
import sys
import time
from contextlib import contextmanager
from importlib.metadata import version
from pathlib import Path

import psutil

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
REPORT = HERE / "results"
BASE = "https://mcauleylab.ucsd.edu/public_datasets/gdrive/goodreads/"
FILES = ("goodreads_interactions.csv", "book_id_map.csv", "goodreads_books.json.gz",
         "goodreads_book_works.json.gz", "goodreads_book_authors.json.gz")
CFG = json.loads((HERE / "protocol.json").read_text(encoding="utf-8"))
PRIVATE = Path(os.environ.get("LOCALAPPDATA") or Path.home() / ".local" / "share") / "FabulaResearch" / "ucsd"
PRIVATE = PRIVATE.resolve()
for forbidden in (REPO, *(Path(v).resolve() for k, v in os.environ.items()
                          if k.lower().startswith("onedrive") and v)):
    if PRIVATE.is_relative_to(forbidden):
        raise RuntimeError("The research data directory must be outside the repo and OneDrive.")
PRIVATE.mkdir(parents=True, exist_ok=True, mode=0o700)
RAW = PRIVATE / "raw"
RAW.mkdir(exist_ok=True, mode=0o700)


def sha(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    with tmp.open("w", encoding="utf-8", newline="\n") as out:
        json.dump(obj, out, sort_keys=True, ensure_ascii=False, allow_nan=False, indent=2)
        out.write("\n")
    tmp.replace(path)


def write_csv(path, rows):
    if not rows:
        raise ValueError(f"No rows for {path.name}")
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    with tmp.open("w", newline="", encoding="utf-8") as out:
        writer = csv.DictWriter(out, fieldnames=rows[0], lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    tmp.replace(path)


def rng(tag):
    return random.Random(f"{CFG['split_seed']}/{tag}")


def environment():
    packages = ("implicit", "scikit-learn", "scipy", "numpy", "threadpoolctl", "psutil", "orjson")
    return {"python": platform.python_version(), "system": platform.system(),
            "release": platform.release(), "architecture": platform.machine(),
            "cpu": platform.processor(), "physical_cores": psutil.cpu_count(logical=False),
            "ram_bytes": psutil.virtual_memory().total,
            "packages": {name: version(name) for name in packages}}


@contextmanager
def timed(costs, label):
    import threading
    proc = psutil.Process()
    started = time.perf_counter()
    peak = [proc.memory_info().rss]
    stop = threading.Event()

    def sample():
        while not stop.wait(0.1):
            peak[0] = max(peak[0], proc.memory_info().rss)

    worker = threading.Thread(target=sample, daemon=True)
    worker.start()
    try:
        yield
    finally:
        stop.set()
        worker.join()
        costs.append({"stage": label, "seconds": round(time.perf_counter() - started, 3),
                      "peak_process_rss_bytes": max(peak[0], proc.memory_info().rss)})
        print(f"{label}: {costs[-1]['seconds']}s", flush=True)


sys.path.insert(0, str(HERE.parent))

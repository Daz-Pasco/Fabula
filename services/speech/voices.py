import sys
from pathlib import Path
from zipfile import ZipFile

LANGUAGES = {"af_heart": "en-us", "bf_emma": "en-gb"}


def keep(source: Path, target: Path) -> None:
    with ZipFile(source) as archive:
        entries = [archive.getinfo(f"{voice}.npy") for voice in LANGUAGES]
        arrays = [archive.read(entry) for entry in entries]
    with ZipFile(target, "x") as kept:
        for entry, array in zip(entries, arrays, strict=True):
            kept.writestr(entry, array)


if __name__ == "__main__":
    keep(*map(Path, sys.argv[1:]))

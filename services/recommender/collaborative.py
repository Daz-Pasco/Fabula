import hashlib
import io
import os
import re
import tempfile
from dataclasses import dataclass
from importlib.metadata import version
from pathlib import Path
from typing import Literal

import numpy as np
from pydantic import BaseModel, ConfigDict, Field

from methods.als import ALSFactors

SHA256 = r"^[0-9a-f]{64}$"
HERE = Path(__file__).parent
SOURCES = (
    "collaborative.py",
    "feedback.py",
    "methods/als.py",
    "training.py",
    "uv.lock",
)


class Source(BaseModel):
    model_config = ConfigDict(extra="forbid")
    purpose: Literal["fabula-consented", "synthetic-fixture"]
    catalogVersion: str = Field(pattern=SHA256)
    interactionsSha256: str = Field(pattern=SHA256)


class TrainingParameters(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    factors: int = Field(default=32, ge=1)
    regularization: float = Field(default=0.1, gt=0)
    beta: float = Field(default=10.0, ge=0)
    seed: int = Field(default=42, ge=0)
    iterations: int = Field(default=20, ge=1)
    num_threads: int = Field(default=1, ge=1)


class Manifest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    format: Literal["fabula-item-factors-v1"]
    implementation: str
    dependencies: dict[str, str]
    source: Source
    parameters: TrainingParameters
    records: dict[str, int]


def dependencies():
    return {
        name: version(name) for name in ("implicit", "numpy", "scipy", "threadpoolctl")
    }


def implementation_version():
    digest = hashlib.sha256()
    for name in SOURCES:
        digest.update((HERE / name).read_text(encoding="utf-8").encode())
    return digest.hexdigest()


@dataclass(frozen=True)
class Artifact:
    model: ALSFactors
    digest: str
    manifest: Manifest


def read_artifact(path, expected_digest, catalog_version, ids, *, purpose) -> Artifact:
    if not re.fullmatch(SHA256, expected_digest):
        raise ValueError("An external artifact SHA-256 pin is required")
    payload = Path(path).read_bytes()
    digest = hashlib.sha256(payload).hexdigest()
    if digest != expected_digest:
        raise ValueError("Artifact digest mismatch")
    with np.load(io.BytesIO(payload), allow_pickle=False) as archive:
        if set(archive.files) != {"manifest", "ids", "counts", "factors"}:
            raise ValueError("Unexpected artifact contents")
        manifest = Manifest.model_validate_json(str(archive["manifest"].item()))
        if (
            manifest.source.purpose != purpose
            or manifest.source.catalogVersion != catalog_version
            or manifest.implementation != implementation_version()
            or manifest.dependencies != dependencies()
            or archive["ids"].tolist() != ids
        ):
            raise ValueError("Artifact incompatible with runtime, purpose or catalog")
        counts, factors = archive["counts"], archive["factors"]
    if (
        counts.shape != (len(ids),)
        or counts.dtype.kind not in "iu"
        or np.any(counts < 0)
        or not np.any(counts > 0)
        or factors.shape != (len(ids), manifest.parameters.factors)
        or factors.dtype != np.float64
        or not np.isfinite(factors).all()
        or np.any(factors[counts == 0] != 0)
    ):
        raise ValueError("Invalid training counts or item factors")
    params = manifest.parameters
    model = ALSFactors(factors, counts, params.regularization, params.beta)
    return Artifact(model, digest, manifest)


def write_artifact(
    path: Path, model: ALSFactors, manifest: Manifest, ids: list[str]
) -> Artifact:
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete_on_close=False) as stream:
        np.savez_compressed(
            stream,
            manifest=manifest.model_dump_json(),
            ids=np.array(ids),
            counts=model.counts,
            factors=model.item_factors,
        )
        stream.seek(0)
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
        stream.close()
        source = manifest.source
        artifact = read_artifact(
            stream.name, digest, source.catalogVersion, ids, purpose=source.purpose
        )
        os.replace(stream.name, path)
    return artifact

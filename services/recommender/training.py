from pathlib import Path

from catalog import WORK_MAP, read_catalog
from collaborative import (
    Artifact,
    Manifest,
    Source,
    TrainingParameters,
    dependencies,
    implementation_version,
    write_artifact,
)
from feedback import read_feedback
from methods.als import train_als


def train(
    catalog: Path,
    source_path: Path,
    feedback_path: Path,
    output: Path,
    params: TrainingParameters,
) -> Artifact:
    protected = (
        catalog,
        catalog.with_name(WORK_MAP),
        source_path,
        feedback_path,
    )
    if any(output.resolve() == path.resolve() for path in protected):
        raise ValueError("Artifact output must be separate from training inputs")
    known = read_catalog(catalog)
    ids = sorted(known.documents)
    source = Source.model_validate_json(source_path.read_bytes())
    if source.catalogVersion != known.version:
        raise ValueError("Source manifest targets a different catalog")
    feedback = read_feedback(feedback_path, source.interactionsSha256, ids)
    model = train_als(feedback.positives, **params.model_dump())
    manifest = Manifest(
        format="fabula-item-factors-v1",
        source=source,
        parameters=params,
        records={**feedback.records, "coveredWorks": int(model.covered.sum())},
        implementation=implementation_version(),
        dependencies=dependencies(),
    )
    return write_artifact(output, model, manifest, ids)

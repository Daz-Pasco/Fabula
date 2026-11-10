from pathlib import Path
from typing import Self

from pydantic import Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

from methods.base import MethodName


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="RECOMMENDER_",
        hide_input_in_errors=True,
    )

    secret: SecretStr = Field(min_length=32)
    method: MethodName
    index_path: Path = Path("artifacts/index.joblib")
    collaborative_path: Path | None = None
    collaborative_sha256: str | None = None
    content_weight: float | None = Field(default=None, gt=0, lt=1)

    @model_validator(mode="after")
    def check_method(self) -> Self:
        has_artifact = self.collaborative_path and self.collaborative_sha256
        if self.method != "tfidf" and not has_artifact:
            raise ValueError(f"The method {self.method} needs a collaborative artifact")
        if self.method == "rrf" and self.content_weight is None:
            raise ValueError("The method rrf needs a content weight")
        return self

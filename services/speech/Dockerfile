FROM ghcr.io/astral-sh/uv:0.13.9-python3.14-trixie-slim AS base
WORKDIR /app

FROM base AS voices
ADD --checksum=sha256:bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d \
    https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin ./
COPY services/speech/voices.py ./
RUN python voices.py voices-v1.0.bin voices.npz

FROM base
ENV OPENBLAS_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1 PATH=/app/.venv/bin:$PATH
ADD --chmod=444 --checksum=sha256:7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5 \
    https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx models/
COPY --from=voices --chmod=444 /app/voices.npz models/
COPY services/speech/pyproject.toml services/speech/uv.lock ./
RUN uv sync --locked --no-dev --no-cache --compile-bytecode
COPY --chmod=444 services/speech/*.py ./
RUN chmod 0555 models && useradd --create-home fabula
USER fabula
EXPOSE 8000
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]

FROM ghcr.io/astral-sh/uv:0.13.9-python3.14-trixie-slim
WORKDIR /app
ENV OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 OMP_NUM_THREADS=1 PATH=/app/.venv/bin:$PATH
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 && rm -rf /var/lib/apt/lists/*
COPY services/recommender/pyproject.toml services/recommender/uv.lock ./
RUN uv sync --locked --no-cache --compile-bytecode
COPY services/recommender/*.py services/recommender/openapi.json ./
COPY services/recommender/methods methods
COPY data/catalog-editions.json data/canonical-work-map.json data/
RUN python build_index.py \
    && python export_openapi.py --check openapi.json \
    && chmod -R a+rX -- *.py methods data artifacts
RUN useradd --create-home fabula
USER fabula
EXPOSE 8000
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]

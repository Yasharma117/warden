# The public demo: one always-on container, one worker, state on one volume.
# Each of those three is load-bearing — docs/deploy.md says why.
FROM python:3.12-slim

COPY --from=ghcr.io/astral-sh/uv:0.11.15 /uv /usr/local/bin/uv

WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy

# Dependencies first, so a code change does not reinstall them.
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

COPY bounded_mandate ./bounded_mandate
RUN uv sync --frozen --no-dev

# Everything a visitor writes lives under /data, which must be a persistent
# volume. The lock that keeps each chain intact holds on one filesystem only.
#
# The model ceilings are deliberately not set here. Public mode refuses to start
# without BM_MODEL_CALLS_PER_MINUTE and BM_MODEL_CALLS_PER_DAY, so they have to
# be chosen on the platform, from the account's real quota, and cannot be
# inherited from an image by accident.
ENV BM_PUBLIC=1 \
    BM_COMMERCE=mock \
    BM_SESSIONS_DIR=/data/sessions \
    BM_LEDGER=/data/operator-ledger.jsonl \
    BM_GRANTS=/data/grants.json \
    BM_LISTS=/data/lists.json \
    BM_DELIVERY=/data/delivery.json \
    BM_KILL_SWITCH=/data/offline.flag

EXPOSE 8000

# One worker, explicitly. The visitor registry and the model budget are in
# memory; a second worker would have its own of each.
CMD ["sh", "-c", "exec /app/.venv/bin/uvicorn bounded_mandate.web:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1"]

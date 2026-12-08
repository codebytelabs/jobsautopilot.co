# syntax=docker/dockerfile:1.7
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    RENDERCV_OFFLINE_ONLY=true \
    XDG_CACHE_HOME=/opt/typst-cache \
    HOME=/home/sandbox

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        gcc \
        fonts-noto-core \
        fonts-ebgaramond \
        fonts-liberation \
    && pip install --no-cache-dir \
        "fastapi>=0.115.6" \
        "uvicorn[standard]>=0.34.0" \
        "pydantic>=2.10.0" \
        "pdfplumber>=0.11.4" \
        "rendercv[full]>=2.8" \
        "typst>=0.13" \
        "pytest>=8.3.0" \
        "httpx>=0.28.0" \
    && apt-get purge -y gcc \
    && apt-get autoremove -y \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --gid 10001 sandbox \
    && useradd --uid 10001 --gid 10001 --create-home --shell /usr/sbin/nologin sandbox

WORKDIR /opt/sandbox
COPY app ./app

RUN mkdir -p /opt/typst-cache /tmp/cv-warm \
    && cd /tmp/cv-warm \
    && rendercv new "Ada Lovelace" \
    && rendercv render Ada_Lovelace_CV.yaml \
    && cd /opt/sandbox \
    && python3 -c "from app.compiler import warm_compiler; warm_compiler()" \
    && chmod -R a+rX /opt/typst-cache \
    && rm -rf /tmp/cv-warm

USER 10001
EXPOSE 8085

CMD ["sh", "-c", "python3 -m uvicorn app.server:app --host 0.0.0.0 --port ${PORT:-8085}"]

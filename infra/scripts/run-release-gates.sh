#!/usr/bin/env sh
set -e

ROOT="$(CDPATH= cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT" || exit 1

node infra/scripts/check-invariants.mjs
uv run python services/engine/app/tailoring/eval_cli.py
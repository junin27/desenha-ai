#!/usr/bin/env bash
# Verificação completa do projeto. Falha no primeiro erro (pipefail evita que um `| tail` esconda falhas).
set -euo pipefail
cd "$(dirname "$0")/.."

PY=ml/.venv/Scripts/python
[ -x "$PY" ] || PY=ml/.venv/bin/python
# Saídas dos testes, para a ficha da vitrine (contagem de testes mostrada no capítulo "Engenharia").
SAIDAS="$(mktemp -d)"
trap 'rm -rf "$SAIDAS"' EXIT

echo "== Python: ruff, mypy --strict, pytest"
"$PY" -m ruff check ml scripts
"$PY" -m ruff format --check ml scripts
"$PY" -m mypy --config-file ml/pyproject.toml ml/src ml/tests scripts
"$PY" -m pytest ml | tee "$SAIDAS/pytest.txt"

echo "== TypeScript: typecheck, lint, testes, build e testes de distribuição"
npm --prefix app run -s typecheck
npm --prefix app run -s lint
npm --prefix app test --silent | tee "$SAIDAS/vitest.txt"
# desempenho roda sozinho: sob os workers da suíte inteira o tempo medido é o da disputa por CPU, não o do jogo
npm --prefix app run -s test:desempenho | tee -a "$SAIDAS/vitest.txt"
# test:dist faz o build e varre o dist/ (sem endereços externos, fontes, CSP, arquivos da mão); sem build, falha.
npm --prefix app run -s test:dist | tee -a "$SAIDAS/vitest.txt"
"$PY" scripts/ficha_da_vitrine.py "$SAIDAS/pytest.txt" "$SAIDAS/vitest.txt"   app/public/modelos/ficha_da_vitrine.json app/dist/modelos/ficha_da_vitrine.json

echo "== OpenSpec"
openspec validate --all --strict

echo "OK: verificação completa passou."

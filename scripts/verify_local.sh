#!/usr/bin/env bash
# Contrôles de qualité sans Docker, Playwright ni configuration de déploiement.
set -euo pipefail
cd "$(dirname "$0")/.."
echo '==> 1/4 Dépôt : secrets et cohérence des dépendances'
python3 scripts/check_repository.py
python3 -m unittest discover -s scripts -p 'test_*.py' -v
echo '==> 2/4 Tests FastAPI avec Poetry (SQLite de test)'
(cd backend && poetry run python -m pytest -q)
echo '==> 3/4 Tests unitaires React'
(cd frontend && npm test)
echo '==> 4/4 Build React et budget des bundles'
(cd frontend && npm run build && npm run perf:bundle)
echo 'VALIDATION LOCALE RÉUSSIE (sans E2E navigateur).'

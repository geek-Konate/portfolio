"""Garde-fous simples pour la qualité du dépôt (stdlib Python uniquement).

Utilisation : python scripts/check_repository.py
En présence de Git, seul le contenu *suivi* est inspecté : le .env local, ignoré,
ne doit pas empêcher un développeur de travailler.
Ce scanner ne remplace ni une revue de sécurité ni un service spécialisé.
"""
from __future__ import annotations

import json
import os
import re
import subprocess
import sys
import tomllib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKIP_DIRS = {'.git', '.venv', '.venv-e2e', 'node_modules', 'dist', 'build', '__pycache__', '.pytest_cache', '.mypy_cache', '.ruff_cache', 'coverage'}
TEXT_EXTENSIONS = {'.py', '.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.json', '.toml', '.yaml', '.yml', '.sh', '.md', '.txt', '.html', '.css'}
SUSPICIOUS_SECRETS = {
    'cle privee': re.compile(r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----'),
    'jeton GitHub': re.compile(r'\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b|\bgithub_pat_[A-Za-z0-9_]{30,}\b'),
    'cle AWS': re.compile(r'\b(?:AKIA|ASIA)[0-9A-Z]{16}\b'),
    'cle API de paiement': re.compile(r'\bsk_live_[A-Za-z0-9]{20,}\b'),
    'cle Resend': re.compile(r'\bre_[A-Za-z0-9]{28,}\b'),
}


def tracked_paths(root: Path) -> tuple[list[Path], bool]:
    """Returns paths and whether they came from Git's index."""
    git = subprocess.run(
        ['git', '-C', str(root), 'rev-parse', '--is-inside-work-tree'],
        stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, check=False,
    )
    if git.returncode == 0 and git.stdout.strip() == b'true':
        proc = subprocess.run(['git', '-C', str(root), 'ls-files', '-z'], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, check=True)
        return [root / os.fsdecode(raw) for raw in proc.stdout.split(b'\0') if raw], True
    paths = []
    for directory, subdirs, files in os.walk(root):
        subdirs[:] = [item for item in subdirs if item not in SKIP_DIRS]
        paths.extend(Path(directory) / item for item in files)
    return paths, False


def is_sensitive_path(relative: Path) -> bool:
    parts = relative.parts
    if any(part in {'node_modules', '.venv', '.venv-e2e', 'uploads', 'secrets', 'dist', 'coverage', '__pycache__'} for part in parts):
        return True
    name = relative.name.lower()
    if name in {'.env', '.envrc', '.npmrc.secret', 'id_rsa', 'id_ed25519', 'credentials.json'}:
        return True
    if name.startswith('.env.') and not name.endswith('.example'):
        return True
    if name.endswith(('.pem', '.key', '.p12', '.pfx', '.sqlite', '.sqlite3', '.db', '.sql')):
        return True
    return False


def secret_detections(text: str) -> list[str]:
    return [name for name, pattern in SUSPICIOUS_SECRETS.items() if pattern.search(text)]


def normalize_dependency(spec: str) -> str:
    """Comparable simple PEP508 requirement (this project uses fixed versions/ranges)."""
    return re.sub(r'\s+', '', spec).lower().replace('_', '-')


def dependencies_in_requirements(path: Path) -> set[str]:
    lines = path.read_text(encoding='utf8').splitlines()
    return {normalize_dependency(line.partition('#')[0]) for line in lines
            if line.strip() and not line.lstrip().startswith(('#', '-r ', '--'))}


def validate_manifests(root: Path) -> list[str]:
    issues: list[str] = []
    pyproject = tomllib.loads((root / 'backend/pyproject.toml').read_text(encoding='utf8'))
    expected = {normalize_dependency(dep) for dep in pyproject['project']['dependencies']}
    actual = dependencies_in_requirements(root / 'backend/requirements.txt')
    if actual != expected:
        issues.append('backend/requirements.txt désynchronisé de backend/pyproject.toml')
    expected_dev = {normalize_dependency(f'{name}{spec}') for name, spec in pyproject['tool']['poetry']['group']['dev']['dependencies'].items()}
    actual_dev = dependencies_in_requirements(root / 'backend/requirements-dev.txt')
    if actual_dev != expected_dev:
        issues.append('backend/requirements-dev.txt désynchronisé de backend/pyproject.toml')
    package = json.loads((root / 'frontend/package.json').read_text(encoding='utf8'))
    lock = json.loads((root / 'frontend/package-lock.json').read_text(encoding='utf8'))
    locked_root = lock.get('packages', {}).get('', {})
    for key in ('dependencies', 'devDependencies'):
        if locked_root.get(key, {}) != package.get(key, {}):
            issues.append(f'frontend/package-lock.json désynchronisé de {key} dans package.json')
    if lock.get('lockfileVersion', 0) < 2:
        issues.append('frontend/package-lock.json : lockfile ancien ou invalide')
    return issues


def inspect_files(root: Path, paths: list[Path], git_mode: bool) -> list[str]:
    issues: list[str] = []
    for path in paths:
        try:
            rel = path.relative_to(root)
        except ValueError:
            continue
        if path.is_symlink():
            issues.append(f'{rel}: lien symbolique suivi, inspection manuelle requise')
            continue
        if is_sensitive_path(rel):
            # Non versionné : en local l'utilisateur peut légitimement posséder son .env.
            if git_mode or rel.name not in {'.env', '.envrc'}:
                issues.append(f'{rel}: chemin sensible dans le dépôt / archive')
            continue
        if not path.is_file() or path.suffix.lower() not in TEXT_EXTENSIONS or path.stat().st_size > 1_000_000:
            continue
        try:
            content = path.read_text(encoding='utf8')
        except UnicodeError:
            continue
        for label in secret_detections(content):
            issues.append(f'{rel}: signature possible ({label}), vérifier sans exposer la valeur')
    return issues


def main() -> int:
    files, git_mode = tracked_paths(ROOT)
    issues = validate_manifests(ROOT) + inspect_files(ROOT, files, git_mode)
    if issues:
        print('Contrôle du dépôt : ECHEC')
        for issue in issues:
            print(' -', issue)
        return 1
    print(f'Contrôle du dépôt : OK ({len(files)} fichiers examinés, source : {"Git" if git_mode else "archive"}).')
    print('Dépendances Python / npm alignées ; aucun chemin sensible ou secret reconnaissable détecté.')
    return 0


if __name__ == '__main__':
    sys.exit(main())

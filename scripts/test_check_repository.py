"""Tests indépendants des dépendances du projet."""
import json
import tempfile
import unittest
from pathlib import Path

from check_repository import (dependencies_in_requirements, inspect_files,
                              is_sensitive_path, normalize_dependency,
                              secret_detections, validate_manifests)


class RepositoryChecksTests(unittest.TestCase):
    def test_sensitive_files_and_directories(self):
        self.assertTrue(is_sensitive_path(Path('backend/.env')))
        self.assertTrue(is_sensitive_path(Path('frontend/.venv-e2e/lib/site.py')))
        self.assertTrue(is_sensitive_path(Path('backend/uploads/media/a.webp')))
        self.assertTrue(is_sensitive_path(Path('backup.sql')))
        self.assertFalse(is_sensitive_path(Path('.env.example')))
        self.assertFalse(is_sensitive_path(Path('frontend/src/App.jsx')))

    def test_detects_obvious_fake_secret_without_printing_it(self):
        token = 'ghp_' + ('Z' * 36)
        self.assertEqual(secret_detections('const token = "' + token + '"'), ['jeton GitHub'])
        self.assertEqual(secret_detections('ADMIN_PASSWORD_HASH=CHANGE_ME'), [])

    def test_only_tracked_local_env_is_rejected(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            env = root / '.env'
            env.write_text('LOCAL_ONLY=true')
            self.assertEqual(inspect_files(root, [env], True), ['.env: chemin sensible dans le dépôt / archive'])
            self.assertEqual(inspect_files(root, [env], False), [])

    def test_dependency_normalization(self):
        self.assertEqual(normalize_dependency('Pillow >= 11.3, <13'), 'pillow>=11.3,<13')
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / 'requirements.txt'
            path.write_text('# comment\n-r requirements.txt\nPillow >=11.3,<13\n', encoding='utf8')
            self.assertEqual(dependencies_in_requirements(path), {'pillow>=11.3,<13'})

    def test_manifests_in_sync(self):
        root = Path(__file__).resolve().parents[1]
        self.assertEqual(validate_manifests(root), [])


if __name__ == '__main__':
    unittest.main()

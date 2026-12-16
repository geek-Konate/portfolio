"""Playwright end-to-end checks (Vite frontend with deterministic mocked API).

Run while Vite is active (no PostgreSQL, credentials, or Docker required):
    python -m unittest discover -s e2e -p 'browser_*.py' -v

Set E2E_BASE_URL for a non-default Vite port, CHROMIUM_EXECUTABLE for system Chrome.
"""
import json
import os
import unittest
from urllib.request import urlopen
from urllib.error import URLError

try:
    from playwright.sync_api import sync_playwright
except ImportError as error:
    raise RuntimeError('Installe la dépendance facultative : pip install playwright') from error

BASE_URL = os.getenv('E2E_BASE_URL', 'http://127.0.0.1:3000').rstrip('/')

PROJECTS = [
    {'id': 1, 'title': 'Authentia', 'description': 'Intégrité documentaire',
     'technologies': ['FastAPI', 'Python', 'Cryptography'], 'screenshots': [], 'image_url': None,
     'featured': True, 'published': True, 'challenge': 'Documents falsifiés',
     'approach': 'Signatures numériques', 'architecture': 'API et base de données',
     'outcomes': 'Vérification des signatures'},
    {'id': 2, 'title': 'Infrastructure Docker', 'description': 'Déploiement reproductible',
     'technologies': ['Docker', 'Kubernetes'], 'screenshots': [], 'image_url': None,
     'featured': False, 'published': True},
]
LABS = [{'id': 4, 'slug': 'docker-lab', 'title': 'Lab Docker',
         'description': 'Orchestration de services', 'category': 'Infrastructure',
         'status': 'documented', 'stack': ['Docker'], 'diagram': ['API', 'PostgreSQL'],
         'goals': ['Reproductibilité'], 'details': 'Réseau conteneurisé',
         'published': True}]
ARTICLES = [{'id': 5, 'slug': 'tests-e2e', 'title': 'Tester les interfaces',
             'excerpt': 'Automatisation navigateur', 'created_at': '2026-11-12T12:00:00Z'}]


def mock_api(route):
    """Fulfill calls without touching the owner's real backend or PostgreSQL."""
    request = route.request
    path = request.url.split('/api/', 1)[-1].split('?', 1)[0]
    status, data = 200, {}
    if path == 'projects':
        data = PROJECTS
    elif path == 'projects/1':
        data = PROJECTS[0]
    elif path == 'projects/2':
        data = PROJECTS[1]
    elif path == 'labs':
        data = LABS
    elif path == 'labs/docker-lab':
        data = LABS[0]
    elif path == 'articles':
        data = ARTICLES
    elif path == 'articles/tests-e2e':
        data = {'id': 5, 'slug': 'tests-e2e', 'title': 'Tester les interfaces',
                'content': '# Tests E2E\n\nUn exemple concret.', 'created_at': '2026-11-12T12:00:00Z'}
    elif path == 'auth/me':
        status, data = 401, {'detail': 'Non authentifié'}
    elif path == 'auth/login':
        status, data = 401, {'detail': 'Identifiants invalides'}
    elif path == 'ping':
        data = {'status': 'alive'}
    else:
        status, data = 404, {'detail': 'Not Found'}
    route.fulfill(status=status, content_type='application/json; charset=utf-8', body=json.dumps(data))


class PortfolioE2E(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        try:
            with urlopen(BASE_URL, timeout=3) as response:
                if response.status != 200:
                    raise ValueError(f'HTTP {response.status}')
        except (URLError, OSError, ValueError) as error:
            raise RuntimeError(f'Vite ne répond pas sur {BASE_URL}. Lance npm run dev avant les tests.') from error
        cls._playwright = sync_playwright().start()
        launch = {'headless': True}
        if os.getenv('CHROMIUM_EXECUTABLE'):
            launch['executable_path'] = os.environ['CHROMIUM_EXECUTABLE']
        cls.browser = cls._playwright.chromium.launch(**launch)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls._playwright.stop()

    def setUp(self):
        self.context = self.browser.new_context(locale='fr-FR', viewport={'width': 1280, 'height': 900})
        self.context.route('**/api/**', mock_api)
        self.page = self.context.new_page()

    def tearDown(self):
        self.context.close()

    def test_home_and_projects_navigation(self):
        self.page.goto(BASE_URL + '/')
        self.page.get_by_role('heading', name='Du code à la production.').wait_for()
        self.page.get_by_role('link', name='Voir mes projets').first.click()
        self.page.get_by_role('heading', name='Projets & réalisations.').wait_for()
        self.page.get_by_text('Authentia').first.wait_for()

    def test_project_search_and_detail(self):
        self.page.goto(BASE_URL + '/projects')
        search = self.page.get_by_role('searchbox', name='Rechercher un projet')
        search.fill('Docker')
        self.page.get_by_text('Infrastructure Docker').first.wait_for()
        self.assertEqual(self.page.get_by_role('link', name='Authentia').count(), 0)
        search.fill('')
        self.page.get_by_role('link', name='Authentia').first.click()
        self.page.get_by_text('Documents falsifiés').wait_for()

    def test_lab_and_article(self):
        self.page.goto(BASE_URL + '/lab')
        self.page.get_by_text('Lab Docker').first.click()
        self.page.get_by_text('Réseau conteneurisé').wait_for()
        self.page.goto(BASE_URL + '/articles')
        self.page.get_by_text('Tester les interfaces').first.click()
        self.page.get_by_text('Un exemple concret.').wait_for()

    def test_unauthorized_admin_redirect(self):
        self.page.goto(BASE_URL + '/admin/projects')
        self.page.get_by_role('heading', name='Connexion sécurisée').wait_for()
        self.assertTrue(self.page.url.endswith('/admin/login'))

    def test_failed_admin_login(self):
        self.page.goto(BASE_URL + '/admin/login')
        self.page.get_by_label('Identifiant').fill('wrong-admin')
        self.page.get_by_label('Mot de passe').fill('wrong-password')
        self.page.get_by_role('button', name='Se connecter').click()
        self.page.get_by_role('alert').get_by_text('Identifiants invalides').wait_for()

    def test_contact_requires_consent(self):
        self.page.goto(BASE_URL + '/contact')
        self.page.locator('input[name="first_name"]').fill('Test')
        self.page.locator('input[name="last_name"]').fill('Utilisateur')
        self.page.locator('input[name="email"]').fill('test@example.com')
        self.page.locator('select[name="topic"]').select_option('Collaboration')
        self.page.locator('textarea[name="message"]').fill('Je souhaite discuter de ce projet.')
        self.page.get_by_role('button', name='Envoyer mon message').click()
        consent = self.page.locator('input[name="agree_terms"]')
        self.assertFalse(consent.evaluate('(element) => element.validity.valid'))


if __name__ == '__main__':
    unittest.main()

import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, safeInternalPath, allPublicRoutes, pageData, renderHtml, renderAdminFallback } from './prerender-utils.mjs';

const template = '<!doctype html><html lang="fr"><head><meta name="description" content="before"><title>Old</title></head><body><div id="root"></div><script src="/assets/main.js"></script></body></html>';

test('échappement HTML : contenu administrateur non interprété', () => {
  assert.equal(escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
});
test('routes publiques refusent traversée, administration et URL externes', () => {
  for (const path of ['//evil.com', '/../secret', '/projects/%2e%2e', '/admin', '/api/private', '/contact?token=x']) {
    assert.throws(() => allPublicRoutes([path]));
  }
  assert.equal(safeInternalPath('/lab/reseau'), '/lab/reseau');
});
test('routes statiques et publiées fusionnées sans doublons', () => {
  const paths = allPublicRoutes(['/projects/3', '/lab/exemple', '/projects/3']);
  assert.equal(paths.filter((path) => path === '/projects/3').length, 1);
  assert.ok(paths.includes('/privacy'));
});
test('rendu inclut du HTML indexable, canonique et JSON-LD sans double description', () => {
  const data = pageData('/articles/mon-article', {
    title: 'Astuces <root>', content: '# Bonsoir <script>alert(1)</script>', created_at: '2026-11-12T12:00:00Z',
  });
  const html = renderHtml(template, '/articles/mon-article', data, 'https://portfolio.example');
  assert.match(html, /<h1>Astuces &lt;root&gt;<\/h1>/);
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.match(html, /rel="canonical" href="https:\/\/portfolio.example\/articles\/mon-article"/);
  assert.match(html, /"@type":"BlogPosting"/);
  assert.equal((html.match(/name="description"/g) || []).length, 1);
  assert.match(html, /src="\/assets\/main.js"/);
});
test('localhost et administration restent noindex', () => {
  const html = renderHtml(template, '/', pageData('/'));
  assert.match(html, /noindex, nofollow/);
  assert.match(renderAdminFallback(template), /noindex, nofollow/);
});
test('évite le HTML non fiabilisé dans les résumés projets', () => {
  const data = pageData('/projects/2', { title: 'A', description: '" onerror="alert(1)' });
  assert.match(data.content, /&quot; onerror=&quot;/);
});

test('slugs non ASCII peuvent être encodés mais pas les traversées de chemins', () => {
  assert.ok(allPublicRoutes(['/articles/r%26d-%C3%A9tude']).includes('/articles/r%26d-%C3%A9tude'));
  assert.throws(() => allPublicRoutes(['/articles/%2fetc']));
  assert.throws(() => allPublicRoutes(['/articles/%252e%252e']));
});

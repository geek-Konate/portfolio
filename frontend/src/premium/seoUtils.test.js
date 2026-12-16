import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSeo, getSiteOrigin, isDevelopmentOrigin, normalizeText } from './seoUtils.js';

test('descriptions nettoyées et tronquées', () => {
  assert.equal(normalizeText('  une \n description   courte '), 'une description courte');
  assert.equal(normalizeText('abcdefgh', 5), 'abcde');
});

test('origines validées, refus des userinfo, scripts, et HTTP public', () => {
  assert.equal(getSiteOrigin('https://portfolio.example'), 'https://portfolio.example');
  assert.equal(getSiteOrigin('http://localhost:3000'), 'http://localhost:3000');
  assert.equal(getSiteOrigin('https://portfolio.example', 'https://public.example/'), 'https://public.example');
  assert.equal(getSiteOrigin('javascript:alert(1)'), null);
  assert.equal(getSiteOrigin('https://me:secret@public.example'), null);
  assert.equal(getSiteOrigin('http://public.example'), null);
  assert.equal(isDevelopmentOrigin('http://127.0.0.1:3000'), true);
});

test('pages locales ne déclarent pas de canonique et ne sont pas indexées', () => {
  const seo = buildSeo({title: 'Accueil', pathname: '/', currentOrigin: 'http://localhost:3000'});
  assert.equal(seo.robots, 'noindex, nofollow');
  assert.equal(seo.url, null);
  assert.equal(seo.structuredData, null);
});

test('pages publiques ont canonique et description, sans paramètres de recherche', () => {
  const seo = buildSeo({title: 'Projets', pathname: '/projects', description: ' Des projets   concrets ', currentOrigin: 'https://portfolio.example'});
  assert.equal(seo.url, 'https://portfolio.example/projects');
  assert.equal(seo.description, 'Des projets concrets');
  assert.equal(seo.robots.startsWith('index'), true);
});

test('404 et brouillons sont explicitement noindex', () => {
  const seo = buildSeo({title: 'Erreur', pathname: '/missing', currentOrigin: 'https://portfolio.example', noIndex: true});
  assert.equal(seo.url, null);
  assert.equal(seo.robots, 'noindex, nofollow');
});

test('schéma Article et schéma projet limités aux pages publiques indexables', () => {
  const article = buildSeo({ title: 'Architecture Kubernetes', description: 'Test', pathname: '/articles/kubernetes', kind: 'article', publishedAt: '2026-11-12T10:00:00Z', currentOrigin: 'https://portfolio.example' });
  assert.equal(article.structuredData['@type'], 'BlogPosting');
  assert.equal(article.structuredData.datePublished, '2026-11-12T10:00:00.000Z');
  const project = buildSeo({title: 'Authentia', pathname: '/projects/2', kind: 'project', currentOrigin: 'https://portfolio.example'});
  assert.equal(project.structuredData['@type'], 'CreativeWork');
  const home = buildSeo({pathname: '/', currentOrigin: 'https://portfolio.example'});
  assert.equal(home.structuredData['@type'], 'WebSite');
});

test('les URLs image non autorisées ne deviennent pas des métadonnées', () => {
  const seo = buildSeo({ title:'Projet', pathname:'/projects/1', currentOrigin:'https://portfolio.example', image:'javascript:alert(1)' });
  assert.equal(seo.imageUrl, null);
  assert.equal(seo.robots.startsWith('index'), true);
});

test('un chemin commençant par // ne détourne pas le domaine canonique', () => {
  const seo = buildSeo({pathname: '//attacker.example/path', currentOrigin:'https://portfolio.example'});
  assert.ok(seo.url.startsWith('https://portfolio.example/'));
});

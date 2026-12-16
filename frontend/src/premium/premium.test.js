import test from 'node:test';
import assert from 'node:assert/strict';
import { buildContactPayload } from './contactUtils.js';
import { filterProjects, projectCategory, projectFilters, projectMedia, projectTechnologies, safeExternalUrl, sortProjects } from './projectUtils.js';

const projects = [
  { id: 1, title: 'SaaS de stock', description: 'Backend commercial', technologies: ['FastAPI', 'PostgreSQL'], featured: true, created_at: '2026-01-01T00:00:00Z' },
  { id: 2, title: 'Docker lab', description: 'Orchestration', technologies: ['Docker', 'Kubernetes'], featured: false, created_at: '2026-10-01T00:00:00Z' },
  { id: 3, title: 'Authentia', description: 'Signature cryptographique', technologies: ['RSA-PSS', 'SHA-256'], featured: false, created_at: '2026-09-01T00:00:00Z' },
];

test('catégories issues des technologies réelles', () => {
  assert.equal(projectCategory(projects[0]), 'Développement');
  assert.equal(projectCategory(projects[1]), 'Infrastructure');
  assert.equal(projectCategory(projects[2]), 'Sécurité');
  assert.deepEqual(projectFilters(projects), ['Tous', 'Développement', 'Infrastructure', 'Sécurité']);
});

test('recherche insensible à la casse et filtrage par catégorie', () => {
  assert.deepEqual(filterProjects(projects, { search: 'FASTAPI' }).map((project) => project.id), [1]);
  assert.deepEqual(filterProjects(projects, { search: 'docKER', category: 'Infrastructure' }).map((project) => project.id), [2]);
  assert.deepEqual(filterProjects(projects, { search: 'k8s' }), []);
});

test('projets mis en avant puis date la plus récente', () => {
  assert.deepEqual(sortProjects(projects).map((project) => project.id), [1, 2, 3]);
  assert.deepEqual(projects.map((project) => project.id), [1, 2, 3]);
});

test('images sans doublons, sans schémas non autorisés', () => {
  assert.deepEqual(projectMedia({ image_url: '/uploads/a.png', screenshots: ['http://localhost:8000/uploads/b.png', '/uploads/a.png', 'javascript:alert(1)', '//evil.example/a'] }), ['/uploads/a.png', 'http://localhost:8000/uploads/b.png']);
  assert.deepEqual(projectTechnologies({ technologies: 'React' }), []);
  assert.equal(safeExternalUrl('javascript:alert(1)'), null);
  assert.equal(safeExternalUrl('https://github.com/example/repo'), 'https://github.com/example/repo');
});

test('formulaire compatible avec le contrat FastAPI /contact', () => {
  const data = new FormData();
  data.set('first_name', ' Marie ');
  data.set('last_name', 'Traoré');
  data.set('email', 'marie@example.org');
  data.set('topic', 'Collaboration');
  data.set('message', 'Bonjour, voici un projet intéressant.');
  data.set('agree_terms', 'on');
  assert.deepEqual(buildContactPayload(data), {
    first_name: 'Marie', last_name: 'Traoré', email: 'marie@example.org', phone: null,
    topic: 'Collaboration', message: 'Bonjour, voici un projet intéressant.', agree_terms: true,
  });
});

test('le consentement absent reste false', () => {
  const data = new FormData();
  assert.equal(buildContactPayload(data).agree_terms, false);
});

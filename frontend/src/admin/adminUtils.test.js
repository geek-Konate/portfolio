import test from 'node:test';
import assert from 'node:assert/strict';
import { STATUS_LABELS, slugify, parseItems, apiError, normalizeLabForm } from './adminUtils.js';

test('slug normalisé et compatible avec les contraintes Pydantic', () => {
  assert.equal(slugify('Système sécurisé : RSA-PSS & SHA-256 !'), 'systeme-securise-rsa-pss-sha-256');
  assert.equal(slugify('    '), '');
});

test('technologies et étapes normalisées, sans doublons', () => {
  assert.deepEqual(parseItems('Docker, Kubernetes\nDocker , Linux'), ['Docker', 'Kubernetes', 'Linux']);
  assert.deepEqual(parseItems(' ,\n, '), []);
});

test('payload Lab conserve séparément statut de travail et publication', () => {
  const result = normalizeLabForm({slug:' lab-test ',title:' Test ',category:' Sécurité ',description:' Description longue et correcte ',details:'Preuve 1\nPreuve 2',status:'in_progress',stack:'Docker, Docker',diagram:'API\nDB',goals:'Test\nScan',featured:0,published:false});
  assert.equal(result.slug, 'lab-test');
  assert.equal(result.status, 'in_progress');
  assert.equal(result.published, false);
  assert.deepEqual(result.diagram, ['API', 'DB']);
  assert.deepEqual(result.stack, ['Docker']);
  assert.equal(STATUS_LABELS.documented, 'Documenté');
});

test('erreurs d’autorisation et de collision interprétées correctement', () => {
  assert.match(apiError({response:{status:401}}), /Session expirée/);
  assert.match(apiError({response:{status:403}}), /CSRF/);
  assert.match(apiError({response:{status:409}}), /existe déjà/);
  assert.equal(apiError({response:{status:409,data:{detail:'Média encore utilisé'}}}), 'Média encore utilisé');
  assert.equal(apiError({response:{data:{detail:'Erreur explicite'}}}), 'Erreur explicite');
});

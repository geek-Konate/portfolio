import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, writeFile, readFile, access, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawn } from 'node:child_process';

function runScript(env) {
  return new Promise((done) => {
    const child = spawn(process.execPath, ['scripts/prerender.mjs'], { cwd: resolve('.'), env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '';
    child.stdout.on('data', (data) => { output += data.toString(); });
    child.stderr.on('data', (data) => { output += data.toString(); });
    child.on('close', (status) => done({ status, output }));
  });
}

test('pré-rendu HTTP réel : contenu public, pas de brouillon', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'portfolio-pr08-'));
  const api = createServer((req, response) => {
    const bodies = {
      '/api/public/prerender-paths': { paths: ['/projects/1', '/lab/lab-public', '/articles/article-public'] },
      '/api/projects': [{ id: 1, title: 'Projet public', published: true, description: 'Visible' }],
      '/api/labs': [{ id: 2, title: 'Lab public', slug: 'lab-public', published: true }],
      '/api/articles': [{ id: 3, title: 'Article public', slug: 'article-public', excerpt: 'Un article' }],
      '/api/projects/1': { id: 1, title: 'Projet public', published: true, description: 'Visible' },
      '/api/lab/lab-public': { id: 2, title: 'Lab public', description: 'Lab visible' },
      '/api/articles/article-public': { id: 3, title: 'Article public', content: '# Publication\nÉditorial', created_at: '2026-11-12T12:00:00Z' },
    };
    const payload = bodies[req.url];
    response.writeHead(payload ? 200 : 404, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(payload || { error: 'not found' }));
  });
  await new Promise((ready) => api.listen(0, '127.0.0.1', ready));
  try {
    await writeFile(join(dir, 'index.html'), '<!doctype html><html><head><title>Vite</title></head><body><div id="root"></div><script type="module" src="/assets/app.js"></script></body></html>');
    const { status, output } = await runScript({ PRERENDER_API_URL: `http://127.0.0.1:${api.address().port}`, PRERENDER_SITE_URL: 'https://portfolio.example', PRERENDER_DIST_DIR: dir });
    assert.equal(status, 0, output);
    assert.match(output, /10 pages publiques pré-rendues/);
    const article = await readFile(join(dir, 'articles/article-public/index.html'), 'utf8');
    assert.match(article, /<h1>Article public<\/h1>/);
    assert.match(article, /canonical" href="https:\/\/portfolio.example\/articles\/article-public"/);
    assert.match(article, /Éditorial/);
    const home = await readFile(join(dir, 'index.html'), 'utf8');
    assert.match(home, /Projet public/);
    await assert.rejects(() => access(join(dir, 'projects/2/index.html')));
  } finally {
    await new Promise((closed) => api.close(closed));
    await rm(dir, { force: true, recursive: true });
  }
});

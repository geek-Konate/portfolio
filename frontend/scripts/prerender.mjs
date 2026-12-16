/** Generate static HTML snapshots for public routes after `vite build`.
 * Requirements: FastAPI running with published content. No Docker or browser dependency.
 * WARNING: snapshots are replaced by React on load; this is NOT SSR hydration.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { allPublicRoutes, pageData, renderHtml } from './prerender-utils.mjs';
import { getSiteOrigin } from '../src/premium/seoUtils.js';

const frontendDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = resolve(process.env.PRERENDER_DIST_DIR || join(frontendDir, 'dist'));
const backend = process.env.PRERENDER_API_URL || 'http://127.0.0.1:8000';
const publicSite = process.env.PRERENDER_SITE_URL || '';
if (publicSite && publicSite !== getSiteOrigin('', publicSite)) {
  throw new Error('PRERENDER_SITE_URL doit être une origine HTTPS valide (HTTP autorisé seulement en local).');
}
const origin = publicSite || 'http://localhost:3000';

async function getJSON(path) {
  const url = new URL(path, backend);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) && process.env.PRERENDER_ALLOW_REMOTE !== '1') {
    throw new Error('Prérendu distant désactivé. Utilise une API locale ou PRERENDER_ALLOW_REMOTE=1.');
  }
  const response = await fetch(url, { signal: AbortSignal.timeout(12000), headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`API ${url.pathname}: HTTP ${response.status}`);
  return response.json();
}

function apiDetailPath(route) { return `/api${route}`; }
function outputPath(route) {
  if (route === '/') return join(distDir, 'index.html');
  const segments = route.slice(1).split('/').map((part) => decodeURIComponent(part));
  return join(distDir, ...segments, 'index.html');
}
async function writePage(path, content) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content, 'utf8');
}

async function main() {
  const template = await readFile(join(distDir, 'index.html'), 'utf8');
  const data = await getJSON('/api/public/prerender-paths');
  const paths = allPublicRoutes(data.paths);
  const collections = {
    projects: await getJSON('/api/projects'),
    labs: await getJSON('/api/labs'),
    articles: await getJSON('/api/articles'),
  };
  const pages = [];
  for (let offset = 0; offset < paths.length; offset += 8) {
    const batch = await Promise.all(paths.slice(offset, offset + 8).map(async (route) => ({
      route, data: pageData(route, route.startsWith('/projects/') || route.startsWith('/lab/') || route.startsWith('/articles/')
        ? await getJSON(apiDetailPath(route)) : {}, collections),
    })));
    pages.push(...batch);
  }
  for (const page of pages) {
    await writePage(outputPath(page.route), renderHtml(template, page.route, page.data, origin));
  }
  console.log(`PR08: ${pages.length} pages publiques pré-rendues. Origine SEO : ${origin}`);
  if (!publicSite) console.log('PR08: PRERENDER_SITE_URL absent : balises noindex pour les snapshots locaux.');
}

main().catch((error) => { console.error(`Échec du pré-rendu : ${error.message}`); process.exitCode = 1; });

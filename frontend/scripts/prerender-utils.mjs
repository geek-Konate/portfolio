/** Deterministic, dependency-free HTML snapshots for crawler/no-JS discovery.
 * React remains the interactive client app; these snapshots are NOT hydrated SSR.
 */
import { buildSeo, normalizeText } from '../src/premium/seoUtils.js';

export const STATIC_ROUTES = Object.freeze(['/', '/projects', '/lab', '/articles', '/about', '/contact', '/privacy']);

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

export function safeInternalPath(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return null;
  if (/[\u0000-\u001f?#]/.test(value)) return null;
  const parts = value.split('/').filter(Boolean);
  if (parts.some((part) => {
    try {
      const decoded = decodeURIComponent(part);
      return decoded === '.' || decoded === '..' || /[/\\\u0000-\u001f]/.test(decoded) || /%2f|%5c|%00|%2e/i.test(decoded);
    } catch { return true; }
  })) return null;
  return '/' + parts.join('/');
}

export function allPublicRoutes(paths) {
  if (!Array.isArray(paths)) throw new TypeError('Le manifeste de routes doit être un tableau.');
  const routes = new Set(STATIC_ROUTES);
  for (const path of paths) {
    const safe = safeInternalPath(path);
    if (!safe || safe.startsWith('/admin') || safe.startsWith('/api/') || safe === '/contact/success') {
      throw new Error(`Route publique interdite : ${String(path).slice(0, 120)}`);
    }
    if (safe !== '/' && !/^\/(?:projects\/\d+|lab\/(?:[a-z0-9-]|%[0-9a-fA-F]{2})+|articles\/(?:[a-z0-9-]|%[0-9a-fA-F]{2})+|projects|lab|articles|about|contact|privacy)$/.test(safe)) {
      throw new Error(`Route inconnue : ${safe}`);
    }
    routes.add(safe);
  }
  return [...routes];
}

export function textFromMarkdown(value, maxLength = 10000) {
  return String(value ?? '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^[\s>#*\-]+/gm, '')
    .replace(/[\r\n]+/g, '\n')
    .slice(0, maxLength);
}

const descriptions = {
  '/': { title: 'Accueil', description: 'Développement full-stack, architectures backend, infrastructure et sécurité : projets documentés et laboratoire technique.' },
  '/projects': { title: 'Projets', description: 'Études de cas, technologies et résultats de projets logiciels et d’infrastructure.' },
  '/lab': { title: 'Engineering Lab', description: 'Expérimentations, infrastructures et documentations techniques.' },
  '/articles': { title: 'Articles techniques', description: 'Articles techniques, architectures, développement et sécurité.' },
  '/about': { title: 'À propos', description: 'Parcours et démarche d’ingénierie logicielle.' },
  '/contact': { title: 'Contact', description: 'Discuter d’une collaboration ou d’un projet technique.' },
  '/privacy': { title: 'Confidentialité', description: 'Informations relatives au traitement des données du formulaire de contact.', noIndex: true },
};

function plainParagraph(text, maxLength = 2500) {
  const value = normalizeText(textFromMarkdown(text), maxLength);
  return value ? `<p>${escapeHtml(value)}</p>` : '';
}

function cardList(entries, prefix, label) {
  if (!entries?.length) return '<p>Aucun contenu publié pour le moment.</p>';
  return `<ul>${entries.slice(0, 200).map((entry) => {
    const id = prefix === 'projects' ? String(entry.id) : encodeURIComponent(String(entry.slug || ''));
    if (!/^([a-z0-9-]|%[0-9a-fA-F]{2})+$/.test(id)) return '';
    return `<li><a href="/${prefix}/${escapeHtml(id)}"><strong>${escapeHtml(entry.title || 'Sans titre')}</strong></a>${plainParagraph(entry.description || entry.excerpt, 200)}</li>`;
  }).join('')}</ul>`;
}

export function pageData(route, record = {}, collections = {}) {
  const base = descriptions[route];
  if (base) {
    let content = '';
    if (route === '/') content = '<p>Je conçois des applications full-stack et explore les architectures backend, l’infrastructure et la cybersécurité.</p>' + cardList(collections.projects || [], 'projects');
    if (route === '/projects') content = cardList(collections.projects || [], 'projects');
    if (route === '/lab') content = cardList(collections.labs || [], 'lab');
    if (route === '/articles') content = cardList(collections.articles || [], 'articles');
    if (route === '/about') content = '<p>Conception, développement, tests, documentation et sécurité des applications.</p>';
    if (route === '/contact') content = '<p>Formulaire de contact disponible lorsque JavaScript est activé.</p>';
    if (route === '/privacy') content = '<p>Les coordonnées transmises par le formulaire servent à répondre aux demandes.</p>';
    return { ...base, content };
  }
  if (route.startsWith('/projects/')) {
    return { title: record.title || 'Projet', description: record.description || 'Étude de cas technique.', kind: 'project', image: record.image_url,
      content: `<p>${escapeHtml(record.description || '')}</p>` + ['challenge', 'approach', 'architecture', 'outcomes'].map((key) => plainParagraph(record[key], 3000)).join('') };
  }
  if (route.startsWith('/lab/')) {
    return { title: record.title || 'Engineering Lab', description: record.description || 'Expérimentation technique.', kind: 'project',
      content: plainParagraph(record.description) + plainParagraph(record.details, 6000) };
  }
  if (route.startsWith('/articles/')) {
    return { title: record.title || 'Article technique', description: normalizeText(textFromMarkdown(record.content), 155) || 'Article technique.', kind: 'article', publishedAt: record.created_at,
      content: `<section>${plainParagraph(record.content, 10000)}</section>` };
  }
  throw new Error(`Route inconnue : ${route}`);
}

/** Replace the root, title, and SEO tags of Vite's HTML in a single controlled pass. */
export function renderHtml(template, route, data, siteOrigin = '') {
  if (!template.includes('<div id="root"></div>') || !template.includes('</head>')) throw new Error('Template Vite non reconnu.');
  const seo = buildSeo({ title: data.title, description: data.description, kind: data.kind, image: data.image, pathname: route,
    publishedAt: data.publishedAt, noIndex: Boolean(data.noIndex), currentOrigin: siteOrigin });
  const meta = [
    `<meta name="description" content="${escapeHtml(seo.description)}" />`,
    `<meta name="robots" content="${escapeHtml(seo.robots)}" />`,
    `<meta property="og:type" content="${seo.kind === 'article' ? 'article' : 'website'}" />`,
    `<meta property="og:title" content="${escapeHtml(seo.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(seo.description)}" />`,
  ];
  if (seo.url) {
    meta.push(`<link rel="canonical" href="${escapeHtml(seo.url)}" />`);
    meta.push(`<meta property="og:url" content="${escapeHtml(seo.url)}" />`);
  }
  if (seo.imageUrl) meta.push(`<meta property="og:image" content="${escapeHtml(seo.imageUrl)}" />`);
  if (seo.structuredData) {
    const json = JSON.stringify(seo.structuredData).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
    meta.push(`<script type="application/ld+json" data-portfolio-seo="true">${json}</script>`);
  }
  const lead = `<div id="root"><main data-prerender="true"><h1>${escapeHtml(data.title)}</h1>${data.content || ''}</main></div>`;
  // Remove only existing static meta tags we own. React's SeoHead later updates them.
  return template
    .replace(/<meta\s+(?:name="description"|property="og:(?:title|description|type)")[^>]*\/?\s*>/g, '')
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(seo.title)}</title>`)
    .replace('</head>', `${meta.join('\n    ')}\n  </head>`)
    .replace('<div id="root"></div>', lead);
}

export function renderAdminFallback(template) {
  return renderHtml(template, '/privacy', {
    title: 'Administration privée', description: 'Accès réservé à l’administrateur.', noIndex: true,
    content: '<p>Cette section nécessite JavaScript et une session authentifiée.</p>',
  });
}

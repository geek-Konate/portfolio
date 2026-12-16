/** Pure SEO helpers, tested without a browser or React. */
const BRAND = 'Engineering Portfolio';
const FALLBACK_DESCRIPTION = 'Portfolio de développement full-stack, architecture backend, infrastructure et sécurité applicative. Études de cas et Engineering Lab.';

export function normalizeText(value, maxLength = 160) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

export function getSiteOrigin(currentOrigin, configuredOrigin = '') {
  for (const candidate of [configuredOrigin, currentOrigin]) {
    try {
      const url = new URL(candidate);
      if (!['https:', 'http:'].includes(url.protocol) || !url.hostname || url.username || url.password) continue;
      if (url.pathname !== '/' || url.search || url.hash) continue;
      if (url.protocol === 'http:' && !['localhost', '127.0.0.1'].includes(url.hostname)) continue;
      return url.origin;
    } catch { /* Ignore invalid or missing origin */ }
  }
  return null;
}

export function isDevelopmentOrigin(origin) {
  try { return ['localhost', '127.0.0.1', '[::1]'].includes(new URL(origin).hostname); }
  catch { return true; }
}

export function buildSeo({ title, description, pathname = '/', currentOrigin = '', configuredOrigin = '', noIndex = false, kind = 'website', publishedAt, image } = {}) {
  const origin = getSiteOrigin(currentOrigin, configuredOrigin);
  const local = isDevelopmentOrigin(currentOrigin);
  const robots = noIndex || local || !origin ? 'noindex, nofollow' : 'index, follow, max-image-preview:large';
  const url = !local && origin && robots.startsWith('index') ? (() => {
    const canonical = new URL(origin);
    // pathname is a browser route, never interpret it as a network-path URL.
    canonical.pathname = String(pathname || '/');
    return canonical.href;
  })() : null;
  const fullTitle = normalizeText(title || 'Accueil', 100);
  const fullDescription = normalizeText(description, 160) || FALLBACK_DESCRIPTION;
  let imageUrl = null;
  if (url && typeof image === 'string' && image) {
    try {
      const candidate = new URL(image, origin);
      if (candidate.protocol === 'https:' || (candidate.protocol === 'http:' && candidate.hostname === 'localhost')) imageUrl = candidate.href;
    } catch { /* Do not expose invalid image addresses */ }
  }
  const data = url && kind === 'article' ? {
    '@context': 'https://schema.org', '@type': 'BlogPosting',
    headline: fullTitle, description: fullDescription, mainEntityOfPage: url,
    ...(Number.isFinite(Date.parse(publishedAt)) ? { datePublished: new Date(publishedAt).toISOString() } : {}),
    ...(imageUrl ? { image: imageUrl } : {}),
  } : url && kind === 'project' ? {
    '@context': 'https://schema.org', '@type': 'CreativeWork',
    name: fullTitle, description: fullDescription, url,
  } : url && pathname === '/' ? {
    '@context': 'https://schema.org', '@type': 'WebSite',
    name: BRAND, description: fullDescription, url,
    inLanguage: 'fr',
  } : null;
  return { title: `${fullTitle} | ${BRAND}`, description: fullDescription, robots, url, imageUrl, kind, structuredData: data };
}

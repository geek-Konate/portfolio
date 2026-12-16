import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { buildSeo } from './seoUtils.js';

function metaNode(attribute, name) {
  const existing = Array.from(document.head.querySelectorAll(`meta[${attribute}]`))
    .find((node) => node.getAttribute(attribute) === name);
  if (existing) return existing;
  const node = document.createElement('meta');
  node.setAttribute(attribute, name);
  document.head.appendChild(node);
  return node;
}

function updateMeta(attribute, name, content) {
  const node = metaNode(attribute, name);
  if (content) node.setAttribute('content', content);
  else node.remove();
}

function updateCanonical(url) {
  let node = document.head.querySelector('link[rel="canonical"]');
  if (!url) { node?.remove(); return; }
  if (!node) { node = document.createElement('link'); node.rel = 'canonical'; document.head.appendChild(node); }
  node.href = url;
}

function updateStructuredData(data) {
  document.head.querySelector('script[data-portfolio-seo]')?.remove();
  if (!data) return;
  const node = document.createElement('script');
  node.type = 'application/ld+json';
  node.dataset.portfolioSeo = 'true';
  // textContent is safe: never interpolate user text into literal HTML source.
  node.textContent = JSON.stringify(data);
  document.head.appendChild(node);
}

/** Browser-side SEO for an SPA. Search crawlers that do not execute JS still need SSR/prerender. */
export default function SeoHead({ title, description, noIndex = false, kind = 'website', publishedAt, image }) {
  const { pathname } = useLocation();
  useEffect(() => {
    const seo = buildSeo({
      title, description, pathname, noIndex, kind, publishedAt, image,
      currentOrigin: window.location.origin,
      configuredOrigin: import.meta.env.VITE_PUBLIC_SITE_URL || '',
    });
    document.title = seo.title;
    updateMeta('name', 'description', seo.description);
    updateMeta('name', 'robots', seo.robots);
    updateCanonical(seo.url);
    updateMeta('property', 'og:type', seo.kind === 'article' ? 'article' : 'website');
    updateMeta('property', 'og:title', seo.title);
    updateMeta('property', 'og:description', seo.description);
    updateMeta('property', 'og:url', seo.url);
    updateMeta('property', 'og:image', seo.imageUrl);
    updateMeta('name', 'twitter:card', seo.imageUrl ? 'summary_large_image' : 'summary');
    updateMeta('name', 'twitter:title', seo.title);
    updateMeta('name', 'twitter:description', seo.description);
    updateStructuredData(seo.structuredData);
  }, [title, description, pathname, noIndex, kind, publishedAt, image]);
  return null;
}

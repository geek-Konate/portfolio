/** Pure, restrictive helpers for managed files. */
export function isManagedMediaUrl(value) {
  return typeof value === 'string' && /^\/uploads\/media\/[a-f0-9]{32}\.webp$/.test(value);
}

export function mediaMarkdown(asset) {
  if (!isManagedMediaUrl(asset?.url)) return '';
  const alt = String(asset.alt_text || asset.original_name || 'Illustration')
    .replace(/[\[\]()\r\n]/g, ' ').trim().slice(0, 200);
  return `![${alt}](${asset.url})`;
}

export function formatMediaSize(value) {
  if (!Number.isFinite(value) || value < 0) return '—';
  return `${(value / 1024).toFixed(1)} Kio`;
}

export function filterMedia(items, search = '') {
  const term = search.trim().toLocaleLowerCase('fr');
  if (!term) return items;
  return items.filter((item) => `${item.original_name} ${item.alt_text} ${item.filename}`.toLocaleLowerCase('fr').includes(term));
}

export function appendMediaUrl(items, url) {
  const current = Array.isArray(items) ? items : [];
  return isManagedMediaUrl(url) && !current.includes(url) ? [...current, url] : current;
}

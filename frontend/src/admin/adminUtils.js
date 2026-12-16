export const STATUS_LABELS = {
  draft: 'Préparation',
  in_progress: 'En cours',
  documented: 'Documenté',
};

export function slugify(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 140);
}

export function parseItems(value) {
  return [...new Set(String(value || '').split(/[\n,]/).map((part) => part.trim()).filter(Boolean))];
}

export function apiError(error, fallback = 'Une erreur est survenue.') {
  const status = error?.response?.status;
  if (status === 401) return 'Session expirée. Recharge la page et reconnecte-toi.';
  if (status === 403) return 'Action refusée : session ou jeton CSRF invalide. Recharge la page.';
  const detail = error?.response?.data?.detail;
  if (status === 409) return typeof detail === 'string' ? detail : 'Cet identifiant URL (slug) existe déjà.';
  if (typeof detail === 'string') return detail;
  if (status === 422) return 'Certains champs sont invalides. Vérifie les informations saisies.';
  return fallback;
}

export function normalizeLabForm(form) {
  return {
    slug: form.slug.trim(),
    title: form.title.trim(),
    category: form.category.trim(),
    description: form.description.trim(),
    details: form.details.trim(),
    stack: parseItems(form.stack),
    diagram: parseItems(form.diagram),
    goals: parseItems(form.goals),
    status: form.status,
    featured: Boolean(form.featured),
    published: Boolean(form.published),
  };
}

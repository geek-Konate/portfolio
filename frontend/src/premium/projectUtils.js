/** Transformations pures des projets retournés par FastAPI. */
export function projectTechnologies(project) {
  return Array.isArray(project?.technologies)
    ? project.technologies.filter((item) => typeof item === 'string' && item.trim())
    : [];
}

export function projectMedia(project) {
  const entries = [project?.image_url, ...(Array.isArray(project?.screenshots) ? project.screenshots : [])];
  const safe = entries.filter((value) => typeof value === 'string' &&
    (/^https?:\/\//i.test(value) || /^\/(?!\/)/.test(value)));
  return [...new Set(safe)];
}

export function projectCategory(project) {
  const value = projectTechnologies(project).join(' ').toLowerCase();
  if (/docker|kubernetes|ansible|terraform|devops|ci\/cd|linux/.test(value)) return 'Infrastructure';
  if (/security|crypt|cyber|trivy|rsa|sha-256/.test(value)) return 'Sécurité';
  return 'Développement';
}

export function projectFilters(projects) {
  return ['Tous', ...['Développement', 'Infrastructure', 'Sécurité'].filter((category) =>
    projects.some((project) => projectCategory(project) === category))];
}

export function filterProjects(projects, { search = '', category = 'Tous' } = {}) {
  const needle = search.trim().toLocaleLowerCase('fr');
  return projects.filter((project) => {
    if (category !== 'Tous' && projectCategory(project) !== category) return false;
    if (!needle) return true;
    const haystack = [project.title, project.description, ...projectTechnologies(project)].join(' ').toLocaleLowerCase('fr');
    return haystack.includes(needle);
  });
}

export function sortProjects(projects) {
  return [...projects].sort((a, b) => {
    if (Boolean(a.featured) !== Boolean(b.featured)) return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    return (Date.parse(b.created_at || '') || 0) - (Date.parse(a.created_at || '') || 0);
  });
}

export function safeExternalUrl(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

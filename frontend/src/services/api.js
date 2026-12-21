import axios from 'axios';

// Same-origin API; the session cookie is HttpOnly, never stored in localStorage.
export const api = axios.create({ baseURL: '/api', withCredentials: true });
let csrfToken = null;

api.interceptors.request.use((config) => {
  if (csrfToken && !['get', 'head', 'options'].includes((config.method || 'get').toLowerCase())) {
    config.headers['X-CSRF-Token'] = csrfToken;
  }
  return config;
});

export async function loginAdmin(username, password) {
  const { data } = await api.post('/auth/login', { username, password });
  csrfToken = data.csrf_token;
  return data;
}

export async function getAdminSession() {
  const { data } = await api.get('/auth/me');
  csrfToken = data.csrf_token;
  return data;
}

export async function logoutAdmin() {
  try {
    await api.post('/auth/logout');
  } finally {
    csrfToken = null;
  }
}

export const getProjects = async () => (await api.get('/projects')).data;
export const getAdminProjects = async () => (await api.get('/admin/projects')).data;
export const getAdminProject = async (id) => (await api.get(`/admin/projects/${id}`)).data;
export const getSkills = async () => (await api.get('/skills')).data;
export const submitContact = async (payload) => (await api.post('/contact', payload)).data;
export const createProject = async (projectData) => (await api.post('/projects', projectData)).data;
export const deleteProject = async (id) => (await api.delete(`/projects/${id}`)).data;
export const updateProject = async (id, projectData) => (await api.put(`/projects/${id}`, projectData)).data;
export const getProject = async (id) => (await api.get(`/projects/${id}`)).data;

export async function addScreenshotsToProject(projectId, files) {
  const formData = new FormData();
  files.forEach((file) => formData.append('new_files', file));
  return (await api.patch(`/projects/${projectId}/screenshots`, formData)).data;
}

export async function uploadScreenshots(files) {
  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));
  return (await api.post('/upload/screenshots', formData)).data.urls;
}

// PR04 — Domain-specific lab API; admin calls retain session cookies + CSRF.
export const getLabs = async () => (await api.get('/labs')).data;
export const getLab = async (slug) => (await api.get(`/labs/${encodeURIComponent(slug)}`)).data;
export const getAdminLabs = async () => (await api.get('/admin/labs')).data;
export const getAdminLab = async (id) => (await api.get(`/admin/labs/${id}`)).data;
export const createLab = async (payload) => (await api.post('/admin/labs', payload)).data;
export const updateLab = async (id, payload) => (await api.put(`/admin/labs/${id}`, payload)).data;
export const deleteLab = async (id) => (await api.delete(`/admin/labs/${id}`)).data;

export const getAdminOverview = async () => (await api.get('/admin/overview')).data;

// PR05 — article publishing; only published content is visible publicly.
export const getArticles = async () => (await api.get('/articles')).data;
export const getArticle = async (slug) => (await api.get(`/articles/${encodeURIComponent(slug)}`)).data;
export const getAdminArticles = async () => (await api.get('/admin/articles')).data;
export const getAdminArticle = async (id) => (await api.get(`/admin/articles/${id}`)).data;
export const createArticle = async (payload) => (await api.post('/admin/articles', payload)).data;
export const updateArticle = async (id, payload) => (await api.put(`/admin/articles/${id}`, payload)).data;
export const deleteArticle = async (id) => (await api.delete(`/admin/articles/${id}`)).data;


// PR06 — Reusable managed images. All methods reuse the same cookie / CSRF client.
export const getAdminMedia = async ({ skip = 0, limit = 48 } = {}) =>
  (await api.get('/admin/media', { params: { skip, limit } })).data;
export const uploadMedia = async (file, altText = '') => {
  const body = new FormData();
  body.append('file', file);
  body.append('alt_text', altText);
  return (await api.post('/admin/media', body)).data;
};
export const updateMediaAlt = async (id, alt_text) =>
  (await api.patch(`/admin/media/${id}`, { alt_text })).data;
export const deleteMedia = async (id) => (await api.delete(`/admin/media/${id}`)).data;


// PR10 — Public profile and authenticated single-owner editing.
export const getProfile = async () => (await api.get('/profile')).data;
export const updateProfile = async (payload) => (await api.put('/admin/profile', payload)).data;


// Dynamic CV Builder endpoints.
export const getCv = async () => (await api.get('/cv')).data;
export const updateCv = async (payload) => (await api.put('/admin/cv', payload)).data;

// Gemini AI assistant (public grounded) & admin helpers.
export const askAiAssistant = async (question, lang = 'fr') =>
  (await api.post('/ai/assistant', { question, lang })).data;
export const aiTranslate = async (text, context = 'portfolio technical content') =>
  (await api.post('/admin/ai/translate', { text, context })).data;
export const aiTailorCv = async (job_description, lang = 'fr') =>
  (await api.post('/admin/ai/tailor-cv', { job_description, lang })).data;
export const aiTranslateCv = async (cv_data) =>
  (await api.post('/admin/ai/translate-cv', { cv_data })).data;

import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { addScreenshotsToProject, createProject, getAdminProject, updateProject } from '../services/api.js';
import { apiError, parseItems } from './adminUtils.js';
import { Notice, PageHeader } from './AdminShared.jsx';
import { MediaPicker } from './AdminMedia.jsx';
import { appendMediaUrl, isManagedMediaUrl } from './mediaUtils.js';

const DEFAULT = { title: '', description: '', technologies: '', github_url: '', live_url: '', image_url: '', featured: false, published: false, challenge: '', approach: '', architecture: '', outcomes: '', screenshots: [] };

export default function AdminProjectEditor() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState(DEFAULT);
  const [files, setFiles] = useState([]);
  const [mediaMode, setMediaMode] = useState(null);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState(location.state?.warning || '');
  useEffect(() => { setWarning(location.state?.warning || ''); }, [location.state?.warning]);

  useEffect(() => {
    if (!editing) return;
    let active = true;
    getAdminProject(id).then((project) => { if (active) setForm({ ...project, technologies: (project.technologies || []).join(', '), screenshots: project.screenshots || [] }); })
      .catch((err) => { if (active) setError(apiError(err, 'Impossible de charger ce projet.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, editing]);

  function change(key, value) { setForm((previous) => ({ ...previous, [key]: value })); }
  function selectMedia(asset) {
    if (mediaMode === 'cover') change('image_url', asset.url);
    if (mediaMode === 'screenshots') setForm((prev) => ({...prev, screenshots: appendMediaUrl(prev.screenshots, asset.url)}));
  }
  async function submit(event) {
    event.preventDefault(); setSaving(true); setError(''); setWarning('');
    const payload = {
      title: form.title.trim(), description: form.description.trim(), technologies: parseItems(form.technologies), screenshots: form.screenshots,
      github_url: form.github_url.trim() || null, live_url: form.live_url.trim() || null,
      image_url: form.image_url.trim() || null, featured: Boolean(form.featured), published: Boolean(form.published),
      challenge: form.challenge?.trim() || null, approach: form.approach?.trim() || null,
      architecture: form.architecture?.trim() || null, outcomes: form.outcomes?.trim() || null,
    };
    if (!payload.title || !payload.description) { setError('Le titre et la description sont obligatoires.'); setSaving(false); return; }
    try {
      const project = editing ? await updateProject(id, payload) : await createProject(payload);
      if (files.length) {
        try { await addScreenshotsToProject(project.id, files); }
        catch (err) { const message = `Projet enregistré, mais les captures n'ont pas été ajoutées : ${apiError(err)}`; if (!editing) navigate(`/admin/projects/${project.id}/edit`, { replace: true, state: { warning: message } }); else setWarning(message); return; }
      }
      navigate('/admin/projects', { replace: true });
    } catch (err) { setError(apiError(err, 'Impossible d’enregistrer le projet.')); }
    finally { setSaving(false); }
  }

  return <><PageHeader eyebrow="PROJECTS / EDITOR" title={editing ? 'Modifier un projet' : 'Nouveau projet'} description="Prépare une étude de cas en brouillon, puis publie-la explicitement."/>
    {loading ? <p role="status">Chargement de la fiche…</p> : <form onSubmit={submit} className="admin-panel admin-form"><Notice>{error}</Notice><Notice type="success">{warning}</Notice>
      <div className="admin-form-grid"><label className="admin-field admin-span-2">Titre du projet *<input required maxLength={220} value={form.title} onChange={(event) => change('title', event.target.value)}/></label>
        <label className="admin-field admin-span-2">Description *<textarea required rows={5} value={form.description} onChange={(event) => change('description', event.target.value)}/></label>
        <label className="admin-field admin-span-2">Technologies <small>Séparées par une virgule</small><input value={form.technologies} onChange={(event) => change('technologies', event.target.value)} placeholder="React, FastAPI, PostgreSQL"/></label>
        <label className="admin-field">URL GitHub<input type="url" value={form.github_url || ''} onChange={(event) => change('github_url', event.target.value)} placeholder="https://github.com/…"/></label>
        <label className="admin-field">URL de démonstration<input type="url" value={form.live_url || ''} onChange={(event) => change('live_url', event.target.value)} placeholder="https://…"/></label>
        <div className="admin-field admin-span-2"><label htmlFor="project-cover-url">Image de couverture (URL)</label><input id="project-cover-url" value={form.image_url || ''} onChange={(event) => change('image_url', event.target.value)} placeholder="/uploads/media/...webp"/><div className="admin-selected-media">{isManagedMediaUrl(form.image_url) && <img src={form.image_url} alt="Aperçu de la couverture sélectionnée"/>}<button type="button" className="admin-btn admin-btn-ghost" onClick={() => setMediaMode('cover')}>Choisir dans la médiathèque</button></div></div>
      </div>
      <fieldset className="admin-publish-panel"><legend>Visibilité du projet</legend><label className="admin-checkbox"><input type="checkbox" checked={Boolean(form.published)} onChange={(event) => change('published', event.target.checked)}/> Publier sur le site public</label><p>Un projet non publié reste accessible uniquement dans l'administration. Les anciens projets seront conservés comme publiés après migration.</p></fieldset>
      <div className="admin-form-grid admin-case-study-fields"><label className="admin-field admin-span-2">Problématique<textarea rows={4} maxLength={12000} value={form.challenge || ''} onChange={(event) => change('challenge', event.target.value)} placeholder="Quel problème devait être résolu ?"/></label><label className="admin-field admin-span-2">Solution et décisions techniques<textarea rows={4} maxLength={12000} value={form.approach || ''} onChange={(event) => change('approach', event.target.value)} placeholder="Quelle solution et pourquoi ?"/></label><label className="admin-field admin-span-2">Architecture et flux<textarea rows={4} maxLength={12000} value={form.architecture || ''} onChange={(event) => change('architecture', event.target.value)} placeholder="Composants, flux, choix d'architecture"/></label><label className="admin-field admin-span-2">Résultats démontrables<textarea rows={4} maxLength={12000} value={form.outcomes || ''} onChange={(event) => change('outcomes', event.target.value)} placeholder="Tests, résultats constatés et limites, sans chiffres inventés"/></label></div>
      <label className="admin-checkbox"><input type="checkbox" checked={form.featured} onChange={(event) => change('featured', event.target.checked)}/> Mettre le projet en avant sur l'accueil</label>
      <div className="admin-field"><span>Captures existantes</span>{form.screenshots?.length ? <ul className="admin-media-list">{form.screenshots.map((src, index) => <li key={`${src}-${index}`}><span>{src}</span><button type="button" onClick={() => change('screenshots', form.screenshots.filter((_, i) => i !== index))}>Retirer de la fiche</button></li>)}</ul> : <small>Aucune capture enregistrée.</small>}</div>
      <div className="admin-selected-media"><button type="button" className="admin-btn admin-btn-ghost" onClick={() => setMediaMode('screenshots')}>Ajouter une capture depuis la médiathèque</button></div>
      <label className="admin-field">Ou importer des captures historiques (images, max. 5 Mio chacune)<input type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif" onChange={(event) => setFiles(Array.from(event.target.files || []))}/></label>
      <div className="admin-form-actions"><Link to="/admin/projects" className="admin-btn admin-btn-ghost">Annuler</Link><button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>{saving ? 'Enregistrement…' : editing ? 'Enregistrer les modifications' : 'Créer le projet'}</button></div>
    </form>}
    {mediaMode && <MediaPicker title={mediaMode === 'cover' ? 'Choisir une couverture' : 'Choisir une capture'} onSelect={selectMedia} onClose={() => setMediaMode(null)}/>}
  </>;
}

import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createLab, getAdminLab, updateLab } from '../services/api.js';
import { apiError, normalizeLabForm, slugify } from './adminUtils.js';
import { Notice, PageHeader } from './AdminShared.jsx';
import { MediaPicker } from './AdminMedia.jsx';
import { mediaMarkdown } from './mediaUtils.js';

const EMPTY = {
  title: '', slug: '', category: 'Infrastructure', description: '', details: '',
  status: 'draft', stack: '', diagram: '', goals: '', featured: false, published: false,
};

export default function AdminLabEditor() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [manualSlug, setManualSlug] = useState(editing);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [mediaOpen, setMediaOpen] = useState(false);

  useEffect(() => {
    if (!editing) return;
    let active = true;
    getAdminLab(id).then((lab) => {
      if (active) setForm({ ...lab, stack: (lab.stack || []).join(', '), diagram: (lab.diagram || []).join('\n'), goals: (lab.goals || []).join('\n') });
    }).catch((err) => { if (active) setError(apiError(err, 'Impossible de charger cette fiche.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [editing, id]);

  function change(name, value) { setForm((previous) => ({ ...previous, [name]: value })); }
  function titleChange(value) { setForm((previous) => ({ ...previous, title: value, slug: manualSlug ? previous.slug : slugify(value) })); }
  function slugChange(value) { setManualSlug(true); change('slug', slugify(value)); }
  async function submit(event) {
    event.preventDefault(); setSaving(true); setError('');
    const payload = normalizeLabForm(form);
    if (payload.slug.length < 3) { setError('Le slug doit contenir au minimum trois caractères.'); setSaving(false); return; }
    try {
      if (editing) await updateLab(id, payload);
      else await createLab(payload);
      navigate('/admin/labs', { replace: true });
    } catch (err) { setError(apiError(err, 'Impossible d’enregistrer la fiche.')); }
    finally { setSaving(false); }
  }

  return <><PageHeader eyebrow="ENGINEERING LAB / EDITOR" title={editing ? 'Modifier une fiche Lab' : 'Nouvelle fiche Lab'} description="Publication contrôlée : une fiche non publiée n'est jamais disponible dans l'API publique."/>
    {loading ? <p role="status">Chargement de la fiche…</p> : <form onSubmit={submit} className="admin-panel admin-form"><Notice>{error}</Notice><div className="admin-form-grid">
      <label className="admin-field admin-span-2">Titre *<input value={form.title} required minLength={3} maxLength={200} onChange={(event) => titleChange(event.target.value)}/></label>
      <label className="admin-field">Slug (URL) *<input required minLength={3} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={140} value={form.slug} onChange={(event) => slugChange(event.target.value)}/><small>Adresse publique : /lab/{form.slug || 'slug'}</small></label>
      <label className="admin-field">Catégorie *<input required minLength={2} maxLength={80} value={form.category} onChange={(event) => change('category', event.target.value)}/></label>
      <label className="admin-field admin-span-2">Résumé *<textarea required minLength={10} rows={3} maxLength={2500} value={form.description} onChange={(event) => change('description', event.target.value)}/></label>
      <div className="admin-field admin-span-2"><label htmlFor="lab-doc">Documentation détaillée <small>Markdown simple, images locales gérées par la médiathèque</small></label><textarea id="lab-doc" rows={7} maxLength={20000} value={form.details || ''} onChange={(event) => change('details', event.target.value)}/><button type="button" className="admin-btn admin-btn-ghost" onClick={() => setMediaOpen(true)}>Insérer une image dans la documentation</button></div>
      <label className="admin-field">Technologies <small>Séparées par des virgules</small><textarea rows={4} value={form.stack} onChange={(event) => change('stack', event.target.value)}/></label>
      <label className="admin-field">Étapes d'architecture <small>Une étape par ligne</small><textarea rows={4} value={form.diagram} onChange={(event) => change('diagram', event.target.value)}/></label>
      <label className="admin-field admin-span-2">Objectifs techniques <small>Un objectif par ligne</small><textarea rows={4} value={form.goals} onChange={(event) => change('goals', event.target.value)}/></label>
      <label className="admin-field">État du travail<select value={form.status} onChange={(event) => change('status', event.target.value)}><option value="draft">Préparation</option><option value="in_progress">En cours</option><option value="documented">Documenté</option></select></label>
    </div>
    <div className="admin-check-grid"><label className="admin-checkbox"><input type="checkbox" checked={form.featured} onChange={(event) => change('featured', event.target.checked)}/> Mettre en avant</label><label className="admin-checkbox"><input type="checkbox" checked={form.published} onChange={(event) => change('published', event.target.checked)}/> Publier sur le site public</label></div>
    <p className="admin-muted">Un Lab peut être en cours de documentation tout en étant publié. Le statut du travail et la visibilité sont indépendants.</p>
    <div className="admin-form-actions"><Link to="/admin/labs" className="admin-btn admin-btn-ghost">Annuler</Link><button type="submit" disabled={saving} className="admin-btn admin-btn-primary">{saving ? 'Enregistrement…' : editing ? 'Enregistrer la fiche' : 'Créer la fiche'}</button></div>
    </form>}
    {mediaOpen && <MediaPicker title="Illustrer le Engineering Lab" onSelect={(asset) => {const snippet=mediaMarkdown(asset); if (snippet) setForm((prev) => ({...prev, details:`${(prev.details || '').trimEnd()}\n\n${snippet}\n`}));}} onClose={() => setMediaOpen(false)}/>}
  </>;
}
